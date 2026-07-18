import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AssistantPanel } from "@/app/components/assistant-panel";
import { createInitialState } from "@/lib/mock-data";

const generatedReply = JSON.stringify({
  situation: "Gate B demand is rising after a train arrival.",
  text: "Redirect Section 200 arrivals to Gate C and review demand in eight minutes.",
  sourceIds: ["PRO-01"],
  confidence: 91,
  actions: ["Review plan"],
  expectedOutcome: "Reduce demand at Gate B before it exceeds capacity.",
  limitations: "Simulated venue data only.",
});

function renderPanel(onAction = vi.fn()) {
  render(
    <AssistantPanel
      role="command"
      state={createInitialState("2026-07-18T12:00:00Z")}
      language="en"
      simpleLanguage={false}
      onAction={onAction}
    />,
  );
  return onAction;
}

afterEach(() => {
  delete window.LanguageModel;
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, "speechSynthesis");
  Reflect.deleteProperty(globalThis, "SpeechSynthesisUtterance");
});

describe("assistant panel interactions", () => {
  it("submits free text and executes only the rendered approved action", () => {
    const onAction = renderPanel();

    fireEvent.change(screen.getByLabelText(/ask onevenue/i), {
      target: { value: "How should we respond to the Gate B surge?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^send$/i }));

    expect(screen.getByText(/gate b is at 92%/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /review plan/i }));
    expect(onAction).toHaveBeenCalledWith("Review plan");
  });

  it("enables Gemini Nano through the browser Prompt API and renders validated output", async () => {
    const destroy = vi.fn();
    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue({
        prompt: vi.fn().mockResolvedValue(generatedReply),
        destroy,
      }),
    };
    renderPanel();

    fireEvent.click(
      screen.getByRole("button", { name: /enable gemini nano/i }),
    );

    expect(
      await screen.findByText(/redirect section 200 arrivals to gate c/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/gemini nano on-device/i)).toBeInTheDocument();
    expect(destroy).toHaveBeenCalled();
  });

  it("keeps the preset fallback usable when on-device AI is unavailable", async () => {
    renderPanel();
    fireEvent.click(
      screen.getByRole("button", { name: /enable gemini nano/i }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /enable gemini nano/i }),
      ).toBeEnabled(),
    );
    expect(screen.getByText(/preset fallback/i)).toBeInTheDocument();
    expect(
      screen.getByText(/i can help with routes, accessible services/i),
    ).toBeInTheDocument();
  });

  it("reports unavailable speech and supports a completed local utterance", () => {
    const unavailableAction = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /read aloud/i }));
    expect(unavailableAction).toHaveBeenCalledWith(
      "Speech synthesis is unavailable",
    );

    const cancel = vi.fn();
    const speak = vi.fn((utterance: SpeechSynthesisUtterance) => {
      utterance.onend?.({} as SpeechSynthesisEvent);
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { cancel, speak },
    });
    Object.defineProperty(globalThis, "SpeechSynthesisUtterance", {
      configurable: true,
      value: class {
        lang = "";
        onend: (() => void) | null = null;
        constructor(readonly text: string) {}
      },
    });

    fireEvent.click(screen.getByRole("button", { name: /read aloud/i }));
    expect(cancel).toHaveBeenCalled();
    expect(speak).toHaveBeenCalled();
  });

  it("ignores empty or whitespace questions", () => {
    renderPanel();
    const input = screen.getByLabelText(/ask onevenue/i);
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: /^send$/i }));
    expect(input).toHaveValue("   ");
  });

  it.each([
    ["es", "es-ES"],
    ["fr", "fr-FR"],
  ] as const)("speaks with the correct language code for %s", (langCode, expectedLang) => {
    const cancel = vi.fn();
    let capturedLang = "";
    const speak = vi.fn((utterance: SpeechSynthesisUtterance) => {
      capturedLang = utterance.lang;
      utterance.onend?.({} as SpeechSynthesisEvent);
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { cancel, speak },
    });
    Object.defineProperty(globalThis, "SpeechSynthesisUtterance", {
      configurable: true,
      value: class {
        lang = "";
        onend: (() => void) | null = null;
        constructor(readonly text: string) {}
      },
    });

    render(
      <AssistantPanel
        role="command"
        state={createInitialState("2026-07-18T12:00:00Z")}
        language={langCode}
        simpleLanguage={false}
        onAction={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /read aloud/i }));
    expect(cancel).toHaveBeenCalled();
    expect(speak).toHaveBeenCalled();
    expect(capturedLang).toBe(expectedLang);
  });

  it("renders progress indicator during model download monitor updates", async () => {
    let triggerProgress: ((loaded: number) => void) | undefined;
    let resolveCreate: ((value: unknown) => void) | undefined;
    window.LanguageModel = {
      availability: vi.fn().mockResolvedValue("downloadable"),
      create: vi.fn().mockImplementation(async ({ monitor }) => {
        const target = new EventTarget();
        monitor?.(target);
        triggerProgress = (loaded: number) => {
          const event = new Event("downloadprogress") as Event & { loaded: number };
          event.loaded = loaded;
          target.dispatchEvent(event);
        };
        return new Promise((resolve) => {
          resolveCreate = resolve;
        });
      }),
    };

    render(
      <AssistantPanel
        role="command"
        state={createInitialState("2026-07-18T12:00:00Z")}
        language="en"
        simpleLanguage={false}
        onAction={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /enable gemini nano/i }));
    
    // Check initial downloading state
    expect(screen.getByRole("button", { name: /preparing…/i })).toBeInTheDocument();
    
    // Wait for api.create to be called
    await waitFor(() => expect(window.LanguageModel?.create).toHaveBeenCalled());
    triggerProgress?.(0.42);
    expect(await screen.findByRole("button", { name: /preparing · 42%/i })).toBeInTheDocument();
    
    // Resolve the create promise to complete the downloading state
    resolveCreate?.({ prompt: vi.fn(), destroy: vi.fn() });

    // Wait for the download promise to resolve
    await screen.findByText(/gemini nano on-device/i);
  });
});
