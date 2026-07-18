import { classifyIncident, getAssistantReply } from "./engine";
import { SUPPORTED_ASSISTANT_ACTIONS } from "./operational-actions";
import type {
  AssistantAvailability,
  AssistantProvider,
  AssistantReply,
  AssistantRequest,
  IncidentDraft,
  OperationalState,
  SanitizedOperationalContext,
} from "./types";

const MAX_QUESTION_LENGTH = 500;
const MODEL_TIMEOUT_MS = 20_000;
const SAFETY_CRITICAL =
  /\b(emergency|evacuate|evacuation|fire|weapon|medical emergency|cardiac|crush|stampede)\b/i;
const ALLOWED_ACTIONS = new Set(SUPPORTED_ASSISTANT_ACTIONS);
const ALLOWED_SOURCE_IDS = new Set([
  "PRO-01",
  "PRO-03",
  "ROUTE-A11",
  "POI-07",
  "AUDIT",
]);

type LanguageModelSession = {
  prompt(
    input: string,
    options?: {
      signal?: AbortSignal;
      responseConstraint?: Record<string, unknown>;
    },
  ): Promise<string>;
  destroy?: () => void;
};

type LanguageModelApi = {
  availability(options?: Record<string, unknown>): Promise<AssistantAvailability>;
  create(options?: {
    expectedInputs?: Array<{ type: "text"; languages: string[] }>;
    expectedOutputs?: Array<{ type: "text"; languages: string[] }>;
    monitor?: (monitor: EventTarget) => void;
    signal?: AbortSignal;
  }): Promise<LanguageModelSession>;
};

declare global {
  interface Window {
    LanguageModel?: LanguageModelApi;
  }
}

const replySchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "situation",
    "text",
    "sourceIds",
    "confidence",
    "actions",
    "expectedOutcome",
    "limitations",
  ],
  properties: {
    situation: { type: "string", maxLength: 220 },
    text: { type: "string", maxLength: 900 },
    sourceIds: {
      type: "array",
      maxItems: 3,
      items: { type: "string", enum: [...ALLOWED_SOURCE_IDS] },
    },
    confidence: { type: "integer", minimum: 0, maximum: 100 },
    actions: {
      type: "array",
      maxItems: 3,
      items: { type: "string", enum: SUPPORTED_ASSISTANT_ACTIONS },
    },
    expectedOutcome: { type: "string", maxLength: 220 },
    limitations: { type: "string", maxLength: 220 },
  },
} as const;

function boundedText(value: string, limit = MAX_QUESTION_LENGTH) {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, limit);
}

function isReply(value: unknown): value is Omit<AssistantReply, "intent" | "mode"> {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.situation === "string" &&
    candidate.situation.length <= 220 &&
    typeof candidate.text === "string" &&
    candidate.text.length <= 900 &&
    Array.isArray(candidate.sourceIds) &&
    candidate.sourceIds.length <= 3 &&
    candidate.sourceIds.every(
      (item) => typeof item === "string" && ALLOWED_SOURCE_IDS.has(item),
    ) &&
    typeof candidate.confidence === "number" &&
    Number.isInteger(candidate.confidence) &&
    candidate.confidence >= 0 &&
    candidate.confidence <= 100 &&
    Array.isArray(candidate.actions) &&
    candidate.actions.length <= 3 &&
    candidate.actions.every(
      (item) => typeof item === "string" && ALLOWED_ACTIONS.has(item),
    ) &&
    typeof candidate.expectedOutcome === "string" &&
    candidate.expectedOutcome.length <= 220 &&
    typeof candidate.limitations === "string" &&
    candidate.limitations.length <= 220
  );
}

function fallbackState(context: SanitizedOperationalContext): OperationalState {
  return {
    scenario: context.scenario,
    matchPhase: context.matchPhase,
    simulatedTime: "17:18",
    zones: {
      north: {
        id: "north",
        name: "North Gate",
        occupancy: context.northGateOccupancy,
        capacity: 100,
        queueMinutes: context.northGateOccupancy >= 90 ? 18 : 8,
        status: context.northGateOccupancy >= 90 ? "congested" : "watch",
      },
    },
    lifts: {
      L1: "available",
      L2: context.liftL2,
      L3: "available",
      L4: "available",
    },
    incidents: [],
    alerts: [],
    tasks: [],
    recommendation: null,
    audit: [],
  };
}

export function sanitizeOperationalContext(
  state: OperationalState,
): SanitizedOperationalContext {
  return {
    scenario: state.scenario,
    matchPhase: boundedText(state.matchPhase, 80),
    liftL2: state.lifts.L2,
    northGateOccupancy: Math.max(
      0,
      Math.min(100, state.zones.north?.occupancy ?? 0),
    ),
    activeIncidentCount: state.incidents.filter(
      (incident) => incident.status !== "resolved",
    ).length,
    recommendationStatus: state.recommendation?.status ?? "none",
  };
}

export class DeterministicAssistantProvider implements AssistantProvider {
  readonly kind = "fallback" as const;

  async availability(): Promise<AssistantAvailability> {
    return "available";
  }

  async respond(request: AssistantRequest): Promise<AssistantReply> {
    return getAssistantReply(
      request.role,
      boundedText(request.question),
      fallbackState(request.context),
      request.language,
      request.simpleLanguage,
    );
  }

  async classifyIncident(
    description: string,
  ): Promise<IncidentDraft> {
    const incident = classifyIncident(boundedText(description), new Date().toISOString());
    return {
      category: incident.category as IncidentDraft["category"],
      location: incident.location as IncidentDraft["location"],
      priority: incident.priority as IncidentDraft["priority"],
      accessibilityImpact: incident.accessibilityImpact,
      assignedRole: incident.accessibilityImpact
        ? "Accessibility-trained volunteer"
        : "Venue volunteer",
      procedure: incident.procedure as IncidentDraft["procedure"],
    };
  }
}

export class BrowserLanguageModelProvider implements AssistantProvider {
  readonly kind = "on-device" as const;

  async availability(): Promise<AssistantAvailability> {
    if (typeof window === "undefined" || !window.LanguageModel) {
      return "unavailable";
    }
    try {
      return await window.LanguageModel.availability({
        expectedInputs: [{ type: "text", languages: ["en", "es", "fr"] }],
        expectedOutputs: [{ type: "text", languages: ["en", "es", "fr"] }],
      });
    } catch {
      return "unavailable";
    }
  }

  async respond(
    request: AssistantRequest,
    signal?: AbortSignal,
  ): Promise<AssistantReply> {
    if (!window.LanguageModel || SAFETY_CRITICAL.test(request.question)) {
      throw new Error("Use approved deterministic safety guidance.");
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    let session: LanguageModelSession | undefined;

    try {
      session = await window.LanguageModel.create({
        expectedInputs: [{ type: "text", languages: ["en", "es", "fr"] }],
        expectedOutputs: [{ type: "text", languages: ["en", "es", "fr"] }],
        signal: controller.signal,
      });
      const prompt = [
        "You are OneVenue, a stadium decision-support assistant.",
        "Use only the supplied simulated context and approved sources.",
        "Never invent live facts, emergency instructions, IDs, procedures, or actions.",
        `Role: ${request.role}. Language: ${request.language}.`,
        `Sanitized context: ${JSON.stringify(request.context)}.`,
        `Question: ${boundedText(request.question)}.`,
        "Return concise JSON matching the required schema.",
      ].join("\n");
      const raw = await session.prompt(prompt, {
        signal: controller.signal,
        responseConstraint: replySchema,
      });
      const parsed: unknown = JSON.parse(raw);
      if (!isReply(parsed)) throw new Error("The on-device response was invalid.");
      return {
        ...parsed,
        intent: "generated",
        mode: "on-device",
        sourceIds: parsed.sourceIds.slice(0, 3),
        text: boundedText(parsed.text, 900),
        situation: boundedText(parsed.situation, 220),
        expectedOutcome: boundedText(parsed.expectedOutcome, 220),
        limitations: boundedText(parsed.limitations, 220),
      };
    } finally {
      window.clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
      session?.destroy?.();
    }
  }

  async classifyIncident(): Promise<IncidentDraft> {
    throw new Error(
      "Incident classification remains deterministic in this safety-focused demo.",
    );
  }
}

export async function respondWithFallback(
  request: AssistantRequest,
  preferOnDevice: boolean,
  signal?: AbortSignal,
): Promise<AssistantReply> {
  const fallback = new DeterministicAssistantProvider();
  if (!preferOnDevice || SAFETY_CRITICAL.test(request.question)) {
    return fallback.respond(request);
  }
  try {
    return await new BrowserLanguageModelProvider().respond(request, signal);
  } catch {
    return fallback.respond(request);
  }
}

export async function prepareOnDeviceAI(
  onProgress?: (loaded: number) => void,
): Promise<AssistantAvailability> {
  const api = typeof window === "undefined" ? undefined : window.LanguageModel;
  if (!api) return "unavailable";
  const availability = await new BrowserLanguageModelProvider().availability();
  if (availability === "unavailable") return availability;
  try {
    const session = await api.create({
      expectedInputs: [{ type: "text", languages: ["en", "es", "fr"] }],
      expectedOutputs: [{ type: "text", languages: ["en", "es", "fr"] }],
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (event) => {
          const progress = event as Event & { loaded?: number };
          onProgress?.(Math.round((progress.loaded ?? 0) * 100));
        });
      },
    });
    session.destroy?.();
    return "available";
  } catch {
    return "unavailable";
  }
}
