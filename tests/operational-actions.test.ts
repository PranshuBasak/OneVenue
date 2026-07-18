import { describe, expect, it } from "vitest";
import {
  SUPPORTED_ASSISTANT_ACTIONS,
  resolveAssistantAction,
} from "@/lib/operational-actions";

describe("assistant operational action registry", () => {
  it("maps every allowlisted action to a safe, deterministic outcome", () => {
    expect(SUPPORTED_ASSISTANT_ACTIONS).toHaveLength(14);

    for (const action of SUPPORTED_ASSISTANT_ACTIONS) {
      const effect = resolveAssistantAction(action);
      expect(effect.message).not.toMatch(/unknown/i);
      expect(["fan", "staff", "accessibility", "command", undefined]).toContain(
        effect.targetRole,
      );
      expect([
        "CONTACT_VOLUNTEER",
        "PUBLISH_ACCESSIBLE_ROUTE",
        undefined,
      ]).toContain(effect.operation);
    }
  });

  it("routes assistance and reroute actions through approved state operations", () => {
    expect(resolveAssistantAction("Request assistance")).toMatchObject({
      targetRole: "accessibility",
      operation: "CONTACT_VOLUNTEER",
    });
    expect(resolveAssistantAction("Publish reroute")).toMatchObject({
      targetRole: "accessibility",
      operation: "PUBLISH_ACCESSIBLE_ROUTE",
    });
  });

  it("keeps clipboard actions bounded to known simulated text", () => {
    expect(resolveAssistantAction("Draft announcement").clipboardText).toBe(
      "OneVenue simulated multilingual crowd announcement",
    );
    expect(resolveAssistantAction("Copy handover").clipboardText).toBe(
      "OneVenue simulated shift handover",
    );
  });

  it("rejects model-invented action identifiers without changing state", () => {
    expect(resolveAssistantAction("Dispatch police immediately")).toEqual({
      message: "Unknown assistant action rejected; no stadium state changed.",
    });
  });
});
