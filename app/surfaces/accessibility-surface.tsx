import { AssistantPanel } from "../components/assistant-panel";
import {
  Pill,
  type PillTone,
  SectionHeader,
  StadiumMap,
} from "../components/stadium-ui";
import { nowIso } from "@/lib/format";
import type {
  Language,
  OperationalState,
  StadiumAction,
} from "@/lib/types";

export function AccessibilitySurface({
  state,
  language,
  simpleLanguage,
  dispatch,
  onAssistantAction,
  onStatus,
}: {
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
  dispatch: (action: StadiumAction) => void;
  onAssistantAction: (action: string) => void;
  onStatus: (message: string) => void;
}) {
  const disrupted = state.lifts.L2 === "unavailable";
  const summary: Array<[string, string, PillTone]> = [
    ["Open requests", disrupted ? "2" : "0", disrupted ? "watch" : "good"],
    [
      "Accessible lifts",
      disrupted ? "3 / 4" : "4 / 4",
      disrupted ? "watch" : "good",
    ],
    ["Trained volunteers", "8", "info"],
    ["Sensory room", "12% full", "good"],
  ];

  return (
    <main id="main-content" className="workspace">
      <SectionHeader
        eyebrow="Accessibility operations"
        title="Barrier-free movement at a glance"
        detail="Routes, facilities, assistance requests, and trained staff"
        action={
          <Pill tone={disrupted ? "watch" : "good"}>
            {disrupted ? "1 route disruption" : "All primary routes open"}
          </Pill>
        }
      />
      <div className="access-summary">
        {summary.map(([label, value, tone]) => (
          <div className="metric-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <Pill tone={tone}>Live demo</Pill>
          </div>
        ))}
      </div>
      <div className="access-layout">
        <section className="card access-map-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">James Wilson · wheelchair profile</p>
              <h2>Gate C → Section 210</h2>
            </div>
            <Pill tone={disrupted ? "watch" : "good"}>
              {disrupted ? "Alternative route active" : "12 min · step-free"}
            </Pill>
          </div>
          <StadiumMap state={state} />
          <div className="route-comparison">
            <div className={disrupted ? "route-disabled" : ""}>
              <span>Primary route</span>
              <strong>Quiet corridor → Lift L2</strong>
              <small>{disrupted ? "Unavailable" : "12 minutes"}</small>
            </div>
            <div>
              <span>Alternative route</span>
              <strong>Access Desk 03 → Lift L3</strong>
              <small>{disrupted ? "16 minutes · active" : "15 minutes"}</small>
            </div>
          </div>
        </section>
        <div className="main-column">
          {disrupted ? (
            <section className="card disruption-card">
              <div className="disruption-icon">!</div>
              <div>
                <p className="eyebrow">Action required</p>
                <h3>Lift L2 has been removed from accessible routes</h3>
                <p>
                  Two affected fans are waiting. Jordan Okafor has been assigned
                  and the Lift L3 route is ready to publish.
                </p>
                <div className="action-row">
                  <button
                    className="button button-primary"
                    type="button"
                    onClick={() => {
                      dispatch({
                        type: "PUBLISH_ACCESSIBLE_ROUTE",
                        now: nowIso(),
                      });
                      onStatus("The Lift L3 accessible route is published.");
                    }}
                  >
                    Publish route
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => {
                      dispatch({ type: "CONTACT_VOLUNTEER", now: nowIso() });
                      onStatus(
                        "Jordan Okafor was contacted and the task is in progress.",
                      );
                    }}
                  >
                    Contact volunteer
                  </button>
                </div>
              </div>
            </section>
          ) : null}
          <AssistantPanel
            role="accessibility"
            state={state}
            language={language}
            simpleLanguage={simpleLanguage}
            onAction={onAssistantAction}
          />
        </div>
      </div>
    </main>
  );
}
