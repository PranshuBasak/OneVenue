"use client";

import { useState } from "react";
import { AssistantPanel } from "../components/assistant-panel";
import {
  Pill,
  type PillTone,
  SectionHeader,
  StadiumMap,
} from "../components/stadium-ui";
import { formatTime, nowIso } from "@/lib/format";
import type {
  Language,
  OperationalState,
  StadiumAction,
} from "@/lib/types";

type CommandMetric = {
  label: string;
  value: string;
  detail: string;
  tone: PillTone;
};

function getCommandMetrics(state: OperationalState): CommandMetric[] {
  const activeIncidents = state.incidents.filter(
    (incident) => incident.status !== "resolved",
  );
  const highPriorityCount = activeIncidents.filter(
    (incident) =>
      incident.priority === "high" || incident.priority === "critical",
  ).length;

  return [
    {
      label: "Stadium occupancy",
      value: "61%",
      detail: "+4% in 15m",
      tone: "info",
    },
    {
      label: "Busiest zone",
      value: `${state.zones.north.occupancy}%`,
      detail: state.zones.north.name,
      tone: state.zones.north.status === "congested" ? "danger" : "watch",
    },
    {
      label: "Active incidents",
      value: String(activeIncidents.length),
      detail: highPriorityCount
        ? `${highPriorityCount} high priority`
        : "No high-priority incidents",
      tone: highPriorityCount ? "danger" : "watch",
    },
    {
      label: "Accessible routes",
      value: state.lifts.L2 === "available" ? "100%" : "92%",
      detail: state.lifts.L2 === "available" ? "All open" : "1 rerouted",
      tone: state.lifts.L2 === "available" ? "good" : "watch",
    },
    {
      label: "Staff available",
      value: "34",
      detail: "8 access trained",
      tone: "good",
    },
  ];
}

export function CommandSurface({
  state,
  language,
  simpleLanguage,
  dispatch,
  onAssistantAction,
  onStatus,
  assistantPrompt,
}: {
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
  dispatch: (action: StadiumAction) => void;
  onAssistantAction: (action: string) => void;
  onStatus: (message: string) => void;
  assistantPrompt?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draftSummary, setDraftSummary] = useState("");
  const activeIncidents = state.incidents.filter(
    (incident) => incident.status !== "resolved",
  );
  const metrics = getCommandMetrics(state);

  return (
    <main id="main-content" className="workspace command-workspace">
      <SectionHeader
        eyebrow="Unity Arena command center"
        title="One shared operational picture"
        detail={`${state.matchPhase} · Simulated time ${state.simulatedTime}`}
        action={
          <div className="action-row">
            <button
              className="button button-secondary"
              type="button"
              onClick={() => dispatch({ type: "RESET", now: nowIso() })}
            >
              Reset scenario
            </button>
            <Pill tone="good">Systems connected</Pill>
          </div>
        }
      />
      <div className="command-metrics">
        {metrics.map(({ label, value, detail, tone }) => (
          <div className="metric-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <Pill tone={tone}>{detail}</Pill>
          </div>
        ))}
      </div>
      <div className="command-grid">
        <section className="card command-map-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Live operating picture</p>
              <h2>Zone load and route status</h2>
            </div>
            <div className="scenario-controls">
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: "TRIGGER_LIFT_FAILURE", now: nowIso() })
                }
              >
                Trigger Lift L2 failure
              </button>
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: "TRIGGER_GATE_SURGE", now: nowIso() })
                }
              >
                Trigger Gate B surge
              </button>
            </div>
          </div>
          <StadiumMap state={state} />
          <div className="zone-bars">
            {Object.values(state.zones).map((zone) => (
              <div className="zone-bar" key={zone.id}>
                <div>
                  <span>{zone.name}</span>
                  <strong>{zone.occupancy}%</strong>
                </div>
                <div className="bar-track">
                  <i
                    className={`bar-fill bar-${zone.status}`}
                    style={{ width: `${zone.occupancy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
        <div className="main-column">
          {state.recommendation ? (
            <section className="card recommendation-card">
              <div className="recommendation-head">
                <div className="ai-orb">AI</div>
                <div>
                  <p className="eyebrow">Decision support recommendation</p>
                  <h3>{state.recommendation.title}</h3>
                </div>
                <Pill
                  tone={
                    state.recommendation.status === "approved" ? "good" : "watch"
                  }
                >
                  {state.recommendation.status}
                </Pill>
              </div>
              <p>{state.recommendation.summary}</p>
              {editing ? (
                <div className="recommendation-editor">
                  <label htmlFor="recommendation-summary">
                    Edit the operator-approved summary
                  </label>
                  <textarea
                    id="recommendation-summary"
                    rows={4}
                    maxLength={600}
                    value={draftSummary}
                    onChange={(event) => setDraftSummary(event.target.value)}
                  />
                  <div className="action-row">
                    <button
                      className="button button-primary"
                      type="button"
                      onClick={() => {
                        const summary = draftSummary.trim();
                        if (!summary) return;
                        dispatch({
                          type: "MODIFY_RECOMMENDATION",
                          summary,
                          actions: state.recommendation?.actions ?? [],
                          now: nowIso(),
                        });
                        setEditing(false);
                        onStatus(
                          "Recommendation updated and returned for approval.",
                        );
                      }}
                    >
                      Save and reapprove
                    </button>
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => setEditing(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}
              <ul className="recommendation-list">
                {state.recommendation.actions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ul>
              <div className="reply-evidence">
                <span>
                  Confidence <strong>{state.recommendation.confidence}%</strong>
                </span>
                <span>
                  Source <strong>{state.recommendation.procedure}</strong>
                </span>
              </div>
              <div className="approval-box">
                <strong>Human approval required</strong>
                <p>
                  No gate, route, announcement, or staff assignment changes
                  automatically.
                </p>
                <div className="action-row">
                  <button
                    className="button button-primary"
                    type="button"
                    disabled={state.recommendation.status === "approved"}
                    onClick={() =>
                      dispatch({
                        type: "APPROVE_RECOMMENDATION",
                        now: nowIso(),
                      })
                    }
                  >
                    {state.recommendation.status === "approved"
                      ? "Approved"
                      : "Approve response"}
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => {
                      setDraftSummary(state.recommendation?.summary ?? "");
                      setEditing(true);
                    }}
                  >
                    Modify
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <section className="card recommendation-empty">
              <div className="ai-orb">AI</div>
              <h3>No elevated operational risk</h3>
              <p>
                Trigger a guided scenario to see role-aware recommendations,
                procedure citations, and approval controls.
              </p>
            </section>
          )}
          <AssistantPanel
            key={assistantPrompt ?? "command-default"}
            role="command"
            state={state}
            language={language}
            simpleLanguage={simpleLanguage}
            onAction={onAssistantAction}
            initialQuestion={assistantPrompt}
          />
        </div>
      </div>
      <div className="operations-lower">
        <section className="card incident-table-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Incident management</p>
              <h3>Active operational queue</h3>
            </div>
          </div>
          <div className="incident-table-scroll">
            <table className="incident-table">
              <caption className="sr-only">
                Active operational incidents and assignments
              </caption>
              <thead>
                <tr>
                  <th scope="col">Priority</th>
                  <th scope="col">Incident</th>
                  <th scope="col">Location</th>
                  <th scope="col">Assigned to</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {activeIncidents.map((incident) => (
                  <tr key={incident.id}>
                    <td>
                      <Pill
                        tone={incident.priority === "high" ? "danger" : "watch"}
                      >
                        {incident.priority}
                      </Pill>
                    </td>
                    <th scope="row">
                      <strong>{incident.category}</strong>
                      <small>{incident.id}</small>
                    </th>
                    <td>{incident.location}</td>
                    <td>{incident.assignedTo ?? "Unassigned"}</td>
                    <td>
                      <Pill
                        tone={incident.status === "assigned" ? "info" : "watch"}
                      >
                        {incident.status}
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card audit-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Trust and traceability</p>
              <h3>Audit history</h3>
            </div>
          </div>
          {state.audit.slice(0, 5).map((entry) => (
            <div className="audit-row" key={entry.id}>
              <span className="audit-dot" />
              <div>
                <strong>{entry.action}</strong>
                <small>
                  {entry.actor} · {formatTime(entry.timestamp)}
                </small>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}

export { getCommandMetrics };
