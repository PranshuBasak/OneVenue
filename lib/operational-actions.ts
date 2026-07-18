import type { Role, StadiumAction } from "./types";

type SupportedOperation = Extract<
  StadiumAction["type"],
  "CONTACT_VOLUNTEER" | "PUBLISH_ACCESSIBLE_ROUTE"
>;

export interface AssistantActionEffect {
  targetRole?: Role;
  operation?: SupportedOperation;
  clipboardText?: string;
  message: string;
}

const ACTION_REGISTRY: Record<string, AssistantActionEffect> = {
  "Open walking directions": {
    targetRole: "fan",
    message: "Walking directions opened in the fan workspace.",
  },
  "Add to itinerary": {
    targetRole: "fan",
    message: "The stop was added to the simulated fan itinerary.",
  },
  "Show text directions": {
    targetRole: "fan",
    message: "Accessible text directions opened in the fan workspace.",
  },
  "Request assistance": {
    targetRole: "accessibility",
    operation: "CONTACT_VOLUNTEER",
    message: "An assistance request was sent to the accessibility desk.",
  },
  "Review incident": {
    targetRole: "command",
    message: "The operational incident queue is open.",
  },
  "Open recommendation": {
    targetRole: "command",
    message: "The command-center recommendation is open for review.",
  },
  "Review plan": {
    targetRole: "command",
    message: "The crowd-response plan is open for operator review.",
  },
  "Draft announcement": {
    targetRole: "command",
    clipboardText: "OneVenue simulated multilingual crowd announcement",
    message: "A simulated announcement draft was copied for operator review.",
  },
  "Copy handover": {
    clipboardText: "OneVenue simulated shift handover",
    message: "The simulated shift handover was copied.",
  },
  "Review audit trail": {
    targetRole: "command",
    message: "The command-center audit trail is open.",
  },
  "Open procedure": {
    targetRole: "staff",
    message: "The approved staff procedure is open.",
  },
  "Escalate to supervisor": {
    targetRole: "staff",
    message: "The simulated escalation was sent to the shift supervisor.",
  },
  "Publish reroute": {
    targetRole: "accessibility",
    operation: "PUBLISH_ACCESSIBLE_ROUTE",
    message: "The approved accessible reroute was published.",
  },
  "Assign volunteer": {
    targetRole: "accessibility",
    operation: "CONTACT_VOLUNTEER",
    message: "An accessibility-trained volunteer was assigned.",
  },
};

export function resolveAssistantAction(action: string): AssistantActionEffect {
  return (
    ACTION_REGISTRY[action] ?? {
      message: "Unknown assistant action rejected; no stadium state changed.",
    }
  );
}

export const SUPPORTED_ASSISTANT_ACTIONS = Object.freeze(
  Object.keys(ACTION_REGISTRY),
);
