"use client";

import { useState } from "react";
import { Pill } from "./stadium-ui";
import { nowIso } from "@/lib/format";
import type { Recommendation, StadiumAction } from "@/lib/types";

export function CommandRecommendation({
  recommendation,
  dispatch,
  onStatus,
}: {
  recommendation: Recommendation | null;
  dispatch: (action: StadiumAction) => void;
  onStatus: (message: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draftSummary, setDraftSummary] = useState("");

  if (!recommendation) {
    return (
      <section className="card recommendation-empty">
        <div className="ai-orb">AI</div>
        <h3>No elevated operational risk</h3>
        <p>
          Trigger a guided scenario to see role-aware recommendations,
          procedure citations, and approval controls.
        </p>
      </section>
    );
  }
  const current = recommendation;

  function saveDraft() {
    const summary = draftSummary.trim();
    if (!summary) return;
    dispatch({
      type: "MODIFY_RECOMMENDATION",
      summary,
      actions: current.actions,
      now: nowIso(),
    });
    setEditing(false);
    onStatus("Recommendation updated and returned for approval.");
  }

  return (
    <section className="card recommendation-card">
      <div className="recommendation-head">
        <div className="ai-orb">AI</div>
        <div>
          <p className="eyebrow">Decision support recommendation</p>
          <h3>{current.title}</h3>
        </div>
        <Pill tone={current.status === "approved" ? "good" : "watch"}>
          {current.status}
        </Pill>
      </div>
      <p>{current.summary}</p>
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
              onClick={saveDraft}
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
        {current.actions.map((action) => (
          <li key={action}>{action}</li>
        ))}
      </ul>
      <div className="reply-evidence">
        <span>
          Confidence <strong>{current.confidence}%</strong>
        </span>
        <span>
          Source <strong>{current.procedure}</strong>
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
            disabled={current.status === "approved"}
            onClick={() =>
              dispatch({
                type: "APPROVE_RECOMMENDATION",
                now: nowIso(),
              })
            }
          >
            {current.status === "approved"
              ? "Approved"
              : "Approve response"}
          </button>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => {
              setDraftSummary(current.summary);
              setEditing(true);
            }}
          >
            Modify
          </button>
        </div>
      </div>
    </section>
  );
}
