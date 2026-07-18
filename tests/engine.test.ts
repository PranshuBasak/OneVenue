import { describe, expect, it } from "vitest";
import {
  classifyIncident,
  getAssistantReply,
  stadiumReducer,
} from "@/lib/engine";
import { createInitialState } from "@/lib/mock-data";

const now = "2026-07-18T12:00:00.000Z";

describe("connected stadium decision engine", () => {
  it("propagates a lift failure to incidents, routing, staffing, alerts, and recommendations", () => {
    const state = stadiumReducer(createInitialState(now), {
      type: "TRIGGER_LIFT_FAILURE",
      now,
    });

    expect(state.lifts.L2).toBe("unavailable");
    expect(state.incidents[0]).toMatchObject({
      id: "INC-1042",
      accessibilityImpact: true,
      priority: "high",
    });
    expect(state.tasks[0].assignee).toBe("Jordan Okafor");
    expect(state.alerts[0].message.es).toContain("ascensor L2");
    expect(state.recommendation?.procedure).toContain("PRO-03");
  });

  it("does not duplicate the lift incident when the same scenario is triggered twice", () => {
    const first = stadiumReducer(createInitialState(now), {
      type: "TRIGGER_LIFT_FAILURE",
      now,
    });
    const second = stadiumReducer(first, {
      type: "TRIGGER_LIFT_FAILURE",
      now,
    });

    expect(second).toBe(first);
    expect(second.incidents.filter((item) => item.id === "INC-1042")).toHaveLength(
      1,
    );
  });

  it("raises Gate B load and requires human approval before publishing an alert", () => {
    const surged = stadiumReducer(createInitialState(now), {
      type: "TRIGGER_GATE_SURGE",
      now,
    });
    expect(surged.zones.north).toMatchObject({
      occupancy: 92,
      status: "congested",
    });
    expect(surged.alerts.some((alert) => alert.id === "ALT-GATE-B")).toBe(false);

    const approved = stadiumReducer(surged, {
      type: "APPROVE_RECOMMENDATION",
      now,
    });
    expect(approved.recommendation?.status).toBe("approved");
    expect(approved.alerts[0].id).toBe("ALT-GATE-B");
  });

  it("changes accessible guidance when Lift L2 becomes unavailable", () => {
    const initial = createInitialState(now);
    const normal = getAssistantReply(
      "fan",
      "Guide me to Section 210 without stairs.",
      initial,
      "en",
    );
    const disrupted = stadiumReducer(initial, {
      type: "TRIGGER_LIFT_FAILURE",
      now,
    });
    const reroute = getAssistantReply(
      "fan",
      "Guide me to Section 210 without stairs.",
      disrupted,
      "fr",
    );

    expect(normal.intent).toBe("accessibleRoute");
    expect(reroute.intent).toBe("reroute");
    expect(reroute.text).toContain("L3");
  });

  it("classifies accessibility reports and cites the approved procedure", () => {
    const incident = classifyIncident(
      "Lift L2 is broken and a wheelchair user needs help.",
      now,
    );

    expect(incident).toMatchObject({
      category: "Accessibility obstruction",
      accessibilityImpact: true,
      assignedTo: "Jordan Okafor",
    });
    expect(incident.procedure).toContain("PRO-03");
  });

  it("updates tasks, route publication, volunteer contact, and edited recommendations", () => {
    const lifted = stadiumReducer(createInitialState(now), {
      type: "TRIGGER_LIFT_FAILURE",
      now,
    });
    const contacted = stadiumReducer(lifted, {
      type: "CONTACT_VOLUNTEER",
      now,
    });
    expect(contacted.tasks.find((task) => task.id === "TASK-89")?.status).toBe(
      "in-progress",
    );

    const published = stadiumReducer(contacted, {
      type: "PUBLISH_ACCESSIBLE_ROUTE",
      now,
    });
    expect(published.alerts.some((alert) => alert.id === "ALT-L2")).toBe(true);

    const modified = stadiumReducer(published, {
      type: "MODIFY_RECOMMENDATION",
      summary: "Use Lift L3 and add a second trained volunteer.",
      actions: ["Confirm Lift L3 is operational"],
      now,
    });
    expect(modified.recommendation).toMatchObject({
      status: "pending",
      summary: "Use Lift L3 and add a second trained volunteer.",
    });

    const taskUpdated = stadiumReducer(modified, {
      type: "UPDATE_TASK",
      taskId: "TASK-89",
      now,
    });
    expect(taskUpdated.tasks.find((task) => task.id === "TASK-89")?.status).toBe(
      "complete",
    );
  });

  it("covers bounded assistant intents and simple-language output", () => {
    const normal = createInitialState(now);
    const cases = [
      ["fan", "vegetarian food", "vegetarian"],
      ["fan", "step-free Section 210", "accessibleRoute"],
      ["command", "Gate B surge", "surge"],
      ["command", "next shift summary", "summary"],
      ["staff", "approved procedure", "procedure"],
      ["fan", "something outside the demo", "fallback"],
    ] as const;

    for (const [role, question, intent] of cases) {
      expect(getAssistantReply(role, question, normal, "en", true).intent).toBe(
        intent,
      );
    }
    expect(
      getAssistantReply("command", "Gate B surge", normal, "en", true).text,
    ).toContain("safe working limit");

    const disrupted = stadiumReducer(normal, {
      type: "TRIGGER_LIFT_FAILURE",
      now,
    });
    expect(
      getAssistantReply(
        "accessibility",
        "What changed nearby?",
        disrupted,
        "en",
      ),
    ).toMatchObject({
      intent: "reroute",
      actions: ["Publish reroute", "Assign volunteer"],
    });
  });

  it("resolves lift disruption, resets state, and safely ignores missing recommendations", () => {
    const initial = createInitialState(now);
    expect(
      stadiumReducer(initial, { type: "APPROVE_RECOMMENDATION", now }),
    ).toBe(initial);
    expect(
      stadiumReducer(initial, {
        type: "MODIFY_RECOMMENDATION",
        summary: "No recommendation",
        actions: [],
        now,
      }),
    ).toBe(initial);

    const failed = stadiumReducer(initial, {
      type: "TRIGGER_LIFT_FAILURE",
      now,
    });
    const resolved = stadiumReducer(failed, {
      type: "RESOLVE_LIFT_INCIDENT",
      now,
    });
    expect(resolved.lifts.L2).toBe("available");
    expect(resolved.incidents.find((item) => item.id === "INC-1042")?.status).toBe(
      "resolved",
    );
    expect(stadiumReducer(resolved, { type: "RESET", now }).scenario).toBe(
      "normal",
    );
  });

  it("classifies crowd and general volunteer reports without inventing accessibility impact", () => {
    expect(classifyIncident("A crowd queue is forming at Gate C", now)).toMatchObject({
      category: "Crowd congestion",
      priority: "high",
      accessibilityImpact: false,
    });
    expect(classifyIncident("A fan needs translation help", now)).toMatchObject({
      category: "Volunteer support request",
      priority: "medium",
      accessibilityImpact: false,
    });
  });

  it("safely ignores unknown actions in the reducer", () => {
    const initial = createInitialState(now);
    const result = stadiumReducer(initial, { type: "UNKNOWN_ACTION_TYPE", now } as unknown as Parameters<typeof stadiumReducer>[1]);
    expect(result).toBe(initial);
  });
});
