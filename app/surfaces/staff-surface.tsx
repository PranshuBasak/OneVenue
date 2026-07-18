"use client";

import { type FormEvent, useState } from "react";
import { AssistantPanel } from "../components/assistant-panel";
import { Pill, SectionHeader } from "../components/stadium-ui";
import { classifyIncident } from "@/lib/engine";
import { nowIso } from "@/lib/format";
import type {
  Language,
  OperationalState,
  StadiumAction,
} from "@/lib/types";

export function StaffSurface({
  state,
  language,
  simpleLanguage,
  dispatch,
  onOpenPrivacy,
  onAssistantAction,
  onStatus,
}: {
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
  dispatch: (action: StadiumAction) => void;
  onOpenPrivacy: () => void;
  onAssistantAction: (action: string) => void;
  onStatus: (message: string) => void;
}) {
  const demoReport =
    "Lift L2 has stopped working and two wheelchair users are waiting.";
  const [description, setDescription] = useState(demoReport);
  const [classified, setClassified] = useState<ReturnType<
    typeof classifyIncident
  > | null>(null);
  const openIncidentCount = state.incidents.filter(
    (item) => item.status !== "resolved",
  ).length;

  function submit(event: FormEvent) {
    event.preventDefault();
    const now = nowIso();
    const incident = classifyIncident(description, now);
    setClassified(incident);
    dispatch({ type: "REPORT_INCIDENT", incident, now });
  }

  return (
    <main id="main-content" className="workspace">
      <SectionHeader
        eyebrow="Volunteer and staff copilot"
        title="Good shift, Alex"
        detail="West Concourse · English, Spanish · Accessibility trained"
        action={<Pill tone="good">On duty · available</Pill>}
      />
      <div className="staff-layout">
        <div className="main-column">
          <section className="card incident-form-card">
            <div className="card-heading">
              <div>
                <p className="eyebrow">Incident intelligence</p>
                <h2>Report what you see</h2>
              </div>
              <button
                className="button button-secondary"
                type="button"
                onClick={onOpenPrivacy}
              >
                Record local voice note
              </button>
            </div>
            <form onSubmit={submit}>
              <label htmlFor="incident-description">
                Describe the incident in your own words
              </label>
              <textarea
                id="incident-description"
                rows={5}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
              <div className="form-footer">
                <p>
                  Voice recordings stay on this device and are never
                  transcribed or uploaded.
                </p>
                <button className="button button-primary" type="submit">
                  Structure incident
                </button>
              </div>
            </form>
          </section>
          {classified ? (
            <section className="card classification-card" aria-live="polite">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Structured result</p>
                  <h3>{classified.category}</h3>
                </div>
                <Pill tone="danger">{classified.priority} priority</Pill>
              </div>
              <dl className="data-grid">
                <div>
                  <dt>Location</dt>
                  <dd>{classified.location}</dd>
                </div>
                <div>
                  <dt>Assigned to</dt>
                  <dd>{classified.assignedTo}</dd>
                </div>
                <div>
                  <dt>Accessibility impact</dt>
                  <dd>{classified.accessibilityImpact ? "Yes" : "No"}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>Assigned</dd>
                </div>
              </dl>
              <div className="procedure-citation">
                <span>Approved source</span>
                <strong>{classified.procedure}</strong>
                <p>
                  Verify Lift L3, protect the waiting area, and send a trained
                  volunteer before publishing the route update.
                </p>
              </div>
            </section>
          ) : null}
          <AssistantPanel
            role="staff"
            state={state}
            language={language}
            simpleLanguage={simpleLanguage}
            onAction={onAssistantAction}
          />
        </div>
        <aside className="side-column">
          <section className="card">
            <div className="card-heading">
              <div>
                <p className="eyebrow">My assignments</p>
                <h3>{state.tasks.length} active tasks</h3>
              </div>
            </div>
            {state.tasks.map((task) => (
              <article className="task-card" key={task.id}>
                <div>
                  <Pill tone={task.status === "assigned" ? "watch" : "info"}>
                    {task.status}
                  </Pill>
                  <small>{task.id}</small>
                </div>
                <strong>{task.title}</strong>
                <p>
                  {task.zone} · {task.assignee}
                </p>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    dispatch({
                      type: "UPDATE_TASK",
                      taskId: task.id,
                      now: nowIso(),
                    });
                    onStatus(
                      task.status === "complete"
                        ? `${task.id} is already complete.`
                        : `${task.id} status updated.`,
                    );
                  }}
                >
                  {task.status === "assigned"
                    ? "Start task →"
                    : task.status === "in-progress"
                      ? "Complete task →"
                      : "Task complete"}
                </button>
              </article>
            ))}
          </section>
          <section className="card shift-card">
            <p className="eyebrow">Shift pulse</p>
            <div>
              <span>Open incidents</span>
              <strong>{openIncidentCount}</strong>
            </div>
            <div>
              <span>Nearby staff</span>
              <strong>6</strong>
            </div>
            <div>
              <span>Procedures cited</span>
              <strong>2</strong>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
