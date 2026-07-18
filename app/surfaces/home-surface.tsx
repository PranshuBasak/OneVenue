import { ROLE_META } from "../app-config";
import { Pill, StadiumMap } from "../components/stadium-ui";
import type { OperationalState, Role } from "@/lib/types";

export function HomeSurface({
  state,
  onEnter,
  onDemo,
}: {
  state: OperationalState;
  onEnter: (role: Role) => void;
  onDemo: () => void;
}) {
  const activeIncidentCount = state.incidents.filter(
    (incident) => incident.status !== "resolved",
  ).length;
  const availableLiftCount = Object.values(state.lifts).filter(
    (lift) => lift === "available",
  ).length;

  return (
    <main id="main-content">
      <section className="hero">
        <div className="hero-copy">
          <Pill tone="info">World Cup 2026 · Smart stadium operations</Pill>
          <h1>
            One stadium.
            <br />
            <span>One shared picture.</span>
          </h1>
          <p className="hero-lede">
            A privacy-first GenAI assistant for navigation, crowd response,
            accessibility, multilingual fan support, and real-time operational
            decisions across one connected venue.
          </p>
          <div className="hero-actions">
            <button className="button button-primary button-large" onClick={onDemo}>
              Start 7-minute guided demo
            </button>
            <button
              className="button button-secondary button-large"
              onClick={() => onEnter("fan")}
            >
              Explore as a fan
            </button>
          </div>
          <div className="trust-strip">
            <span>Gemini Nano via Chrome Prompt API</span>
            <span>Human approval required</span>
            <span>Local-only media</span>
            <span>WCAG 2.2 AA focused</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="pulse-card">
            <div className="pulse-card-head">
              <div>
                <p className="eyebrow">Unity Arena pulse</p>
                <strong>{state.matchPhase}</strong>
              </div>
              <Pill tone="good">Stable</Pill>
            </div>
            <StadiumMap state={state} compact />
            <div className="pulse-metrics">
              <span>
                <strong>68%</strong> busiest gate
              </span>
              <span>
                <strong>{activeIncidentCount}</strong> active incident
              </span>
              <span>
                <strong>{availableLiftCount}/4</strong> lifts ready
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="role-section" aria-labelledby="role-heading">
        <div className="role-intro">
          <p className="eyebrow">One connected platform</p>
          <h2 id="role-heading">Choose your matchday view</h2>
          <p>
            Every role reads and changes the same simulated operational state.
          </p>
        </div>
        <div className="role-grid">
          {(
            [
              [
                "fan",
                "Find food, services, alerts, and personalized routes.",
                "Sofia has 25 minutes before kickoff.",
              ],
              [
                "staff",
                "Report incidents and receive procedure-grounded guidance.",
                "One trained volunteer is available nearby.",
              ],
              [
                "accessibility",
                "Protect barrier-free routes and coordinate assistance.",
                "All four lifts are currently operational.",
              ],
              [
                "command",
                "Monitor crowd risk and approve operational responses.",
                "Five zones feed one shared operating picture.",
              ],
            ] as const
          ).map(([role, description, status]) => (
            <button
              className="role-card"
              type="button"
              key={role}
              onClick={() => onEnter(role)}
            >
              <span className="role-icon" aria-hidden="true">
                {ROLE_META[role].icon}
              </span>
              <span className="role-label">{ROLE_META[role].label}</span>
              <span className="role-description">{description}</span>
              <span className="role-status">{status}</span>
              <span className="role-link">Open workspace →</span>
            </button>
          ))}
        </div>
      </section>

      <section className="impact-section" aria-labelledby="impact-heading">
        <div className="role-intro">
          <p className="eyebrow">Problem statement coverage</p>
          <h2 id="impact-heading">
            How GenAI improves a World Cup 2026 matchday
          </h2>
          <p>
            OneVenue turns simulated venue context into role-specific guidance
            while approved procedures and human operators remain in control.
          </p>
        </div>
        <div className="impact-grid">
          {[
            [
              "Navigation",
              "Profile-aware routes adapt to the fan’s seat, mobility needs, queues, and lift status.",
            ],
            [
              "Crowd + transport",
              "A train-arrival surge becomes an explainable gate-redirection plan before capacity is exceeded.",
            ],
            [
              "Accessibility",
              "A lift failure recalculates step-free routes and coordinates trained assistance across roles.",
            ],
            [
              "Multilingual support",
              "Fans receive consistent English, Spanish, or French guidance from the same operational state.",
            ],
            [
              "Operational intelligence",
              "Incidents, tasks, sources, confidence, expected outcomes, and shift handovers stay connected.",
            ],
            [
              "Real-time decisions",
              "Gemini Nano may summarize bounded context on-device, but schemas, allowlisted actions, and human approvals stay deterministic.",
            ],
          ].map(([title, detail]) => (
            <article className="impact-card" key={title}>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
