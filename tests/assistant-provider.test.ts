import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BrowserLanguageModelProvider,
  DeterministicAssistantProvider,
  prepareOnDeviceAI,
  respondWithFallback,
  sanitizeOperationalContext,
} from "@/lib/assistant-provider";
import { createInitialState } from "@/lib/mock-data";

const request = {
  role: "command" as const,
  language: "en" as const,
  question: "How should we respond to the Gate B surge?",
  context: sanitizeOperationalContext(createInitialState("2026-07-18T12:00:00Z")),
};

afterEach(() => {
  delete window.LanguageModel;
  vi.restoreAllMocks();
});

describe("assistant provider boundary", () => {
  it("exposes only bounded, non-sensitive operational context", () => {
    const state = createInitialState("2026-07-18T12:00:00Z");
    state.incidents[0].description = "Private reporter name and exact coordinates";
    const context = sanitizeOperationalContext(state);

    expect(context).toEqual({
      scenario: "normal",
      matchPhase: "Pre-match · T−42 min",
      liftL2: "available",
      northGateOccupancy: 68,
      activeIncidentCount: 1,
      recommendationStatus: "none",
    });
    expect(JSON.stringify(context)).not.toContain("Private reporter");
  });

  it("returns validated on-device structured output", async () => {
    const destroy = vi.fn();
    const prompt = vi.fn().mockResolvedValue(
      JSON.stringify({
        situation: "Gate B demand is elevated.",
        text: "Open Gate C and deploy two volunteers.",
        sourceIds: ["PRO-01"],
        confidence: 91,
        actions: ["Review plan"],
        expectedOutcome: "Reduce Gate B demand within eight minutes.",
        limitations: "Simulated data only.",
      }),
    );
    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue({ prompt, destroy }),
    };

    const reply = await new BrowserLanguageModelProvider().respond(request);

    expect(reply.mode).toBe("on-device");
    expect(reply.sourceIds).toEqual(["PRO-01"]);
    expect(prompt.mock.calls[0][0]).not.toContain("media");
    expect(destroy).toHaveBeenCalled();
  });

  it("falls back when model output is invalid", async () => {
    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue({
        prompt: vi.fn().mockResolvedValue('{"actions":["Invent unsafe action"]}'),
        destroy: vi.fn(),
      }),
    };

    const reply = await respondWithFallback(request, true);

    expect(reply.mode).toBe("fallback");
    expect(reply.intent).toBe("surge");
  });

  it("rejects model-invented sources even when the JSON shape is valid", async () => {
    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue({
        prompt: vi.fn().mockResolvedValue(
          JSON.stringify({
            situation: "Gate demand is elevated.",
            text: "Use an invented source.",
            sourceIds: ["MODEL-INVENTED"],
            confidence: 90,
            actions: ["Review plan"],
            expectedOutcome: "Unknown",
            limitations: "Unknown",
          }),
        ),
        destroy: vi.fn(),
      }),
    };

    await expect(respondWithFallback(request, true)).resolves.toMatchObject({
      mode: "fallback",
      intent: "surge",
    });
  });

  it("bypasses the model for safety-critical requests", async () => {
    const create = vi.fn();
    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("available"),
      create,
    };

    const reply = await respondWithFallback(
      { ...request, question: "Start an emergency evacuation" },
      true,
    );

    expect(reply.mode).toBe("fallback");
    expect(create).not.toHaveBeenCalled();
  });

  it("reports unavailable and supports explicit model preparation", async () => {
    await expect(prepareOnDeviceAI()).resolves.toBe("unavailable");

    const destroy = vi.fn();
    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("downloadable"),
      create: vi.fn().mockImplementation(async ({ monitor }) => {
        const target = new EventTarget();
        monitor?.(target);
        const event = new Event("downloadprogress") as Event & { loaded: number };
        event.loaded = 0.5;
        target.dispatchEvent(event);
        return { prompt: vi.fn(), destroy };
      }),
    };
    const progress = vi.fn();

    await expect(prepareOnDeviceAI(progress)).resolves.toBe("available");
    expect(progress).toHaveBeenCalledWith(50);
    expect(destroy).toHaveBeenCalled();
  });

  it("keeps deterministic response and incident classification available offline", async () => {
    const provider = new DeterministicAssistantProvider();
    await expect(provider.availability()).resolves.toBe("available");
    await expect(provider.respond(request)).resolves.toMatchObject({
      mode: "fallback",
      intent: "surge",
    });
    await expect(
      provider.classifyIncident("Lift L2 is broken"),
    ).resolves.toMatchObject({
      category: "Accessibility obstruction",
      assignedRole: "Accessibility-trained volunteer",
    });
  });

  it("handles capability errors and model preparation failure", async () => {
    await expect(
      new BrowserLanguageModelProvider().availability(),
    ).resolves.toBe("unavailable");

    window.LanguageModel = {
      availability: vi.fn().mockRejectedValue(new Error("blocked")),
      create: vi.fn(),
    };
    await expect(new BrowserLanguageModelProvider().availability()).resolves.toBe(
      "unavailable",
    );

    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("downloadable"),
      create: vi.fn().mockRejectedValue(new Error("download failed")),
    };
    await expect(prepareOnDeviceAI()).resolves.toBe("unavailable");
  });

  it("refuses generative emergency handling and incident classification", async () => {
    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn(),
    };
    const provider = new BrowserLanguageModelProvider();

    await expect(
      provider.respond({ ...request, question: "Fire emergency at Gate B" }),
    ).rejects.toThrow(/deterministic safety guidance/i);
    await expect(
      provider.classifyIncident(),
    ).rejects.toThrow(/classification remains deterministic/i);
  });
});
