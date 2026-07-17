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
});
