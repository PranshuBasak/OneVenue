"use client";

import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  classifyIncident,
  getAssistantReply,
  stadiumReducer,
} from "@/lib/engine";
import {
  COPY,
  FAN_PROFILES,
  GUIDED_STEPS,
  QUICK_PROMPTS,
  createInitialState,
} from "@/lib/mock-data";
import {
  MAX_CAPTURE_BYTES,
  captureUsage,
  clearCaptures,
  clearOperationalState,
  deleteCapture,
  listCaptures,
  loadOperationalState,
  saveCapture,
  saveOperationalState,
} from "@/lib/storage";
import type {
  AccessibilityPreferences,
  CaptureKind,
  CaptureRecord,
  Language,
  OperationalState,
  Role,
  StadiumAction,
} from "@/lib/types";

type Surface = Role | "home";

const ROLE_META: Record<
  Role,
  { label: string; short: string; icon: string }
> = {
  fan: { label: "Fan experience", short: "Fan", icon: "◎" },
  staff: { label: "Staff copilot", short: "Staff", icon: "◇" },
  accessibility: {
    label: "Accessibility desk",
    short: "Access",
    icon: "✦",
  },
  command: { label: "Command center", short: "Command", icon: "⌁" },
};

const DEFAULT_PREFS: AccessibilityPreferences = {
  highContrast: false,
  largeText: false,
  reducedMotion: false,
  simpleLanguage: false,
};

function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function bytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function nowIso() {
  return new Date().toISOString();
}

function Pill({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "good" | "watch" | "danger" | "info";
  children: ReactNode;
}) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function SectionHeader({
  eyebrow,
  title,
  detail,
  action,
}: {
  eyebrow: string;
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        {detail ? <p className="section-detail">{detail}</p> : null}
      </div>
      {action}
    </div>
  );
}

function StadiumMap({
  state,
  compact = false,
}: {
  state: OperationalState;
  compact?: boolean;
}) {
  const liftClosed = state.lifts.L2 === "unavailable";
  return (
    <div
      className={`stadium-map ${compact ? "map-compact" : ""}`}
      role="img"
      aria-label={`Unity Arena schematic. North Gate is ${state.zones.north.occupancy}% occupied. Lift L2 is ${state.lifts.L2}.`}
    >
      <div className="map-grid" aria-hidden="true" />
      <div className="stadium-bowl">
        <div className="pitch">
          <span>UNITY ARENA</span>
          <small>Match-ready</small>
        </div>
      </div>
      <div className="map-node node-north">
        <span>Gate B</span>
        <strong>{state.zones.north.occupancy}%</strong>
      </div>
      <div className="map-node node-east">
        <span>Food East</span>
        <strong>6m</strong>
      </div>
      <div className="map-node node-west">
        <span>Lift L2</span>
        <strong className={liftClosed ? "text-danger" : "text-good"}>
          {liftClosed ? "Closed" : "Open"}
        </strong>
      </div>
      <div className="map-node node-south">
        <span>Gate C</span>
        <strong>{state.zones.south.queueMinutes}m</strong>
      </div>
      <div className={`route-line ${liftClosed ? "route-rerouted" : ""}`}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="map-legend">
        <span>
          <i className="legend-dot legend-live" /> Live simulation
        </span>
        <span>
          <i className="legend-dot legend-route" /> Accessible route
        </span>
      </div>
    </div>
  );
}

function AssistantPanel({
  role,
  state,
  language,
  simpleLanguage,
}: {
  role: Role;
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
}) {
  const [input, setInput] = useState("");
  const [lastQuestion, setLastQuestion] = useState(QUICK_PROMPTS[role][0]);
  const reply = useMemo(
    () =>
      getAssistantReply(
        role,
        lastQuestion,
        state,
        language,
        simpleLanguage,
      ),
    [language, lastQuestion, role, simpleLanguage, state],
  );
  const [spoken, setSpoken] = useState(false);

  function submit(value: string) {
    const question = value.trim();
    if (!question) return;
    setLastQuestion(question);
    setInput("");
  }

  function speak() {
    if (!reply || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(reply.text);
    utterance.lang =
      language === "es" ? "es-ES" : language === "fr" ? "fr-FR" : "en-US";
    utterance.onend = () => setSpoken(false);
    setSpoken(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <section className="assistant card" aria-labelledby={`${role}-assistant`}>
      <div className="assistant-title">
        <div className="ai-orb" aria-hidden="true">
          OV
        </div>
        <div>
          <p className="eyebrow">Context-aware decision support</p>
          <h3 id={`${role}-assistant`}>OneVenue Assistant</h3>
        </div>
        <Pill tone="info">Preset AI demo</Pill>
      </div>
      <div className="assistant-body" aria-live="polite">
        {reply ? (
          <>
            <p className="assistant-response">{reply.text}</p>
            <div className="reply-evidence">
              <span>
                Confidence <strong>{reply.confidence}%</strong>
              </span>
              <span>
                Source <strong>{reply.source}</strong>
              </span>
            </div>
            <div className="action-row">
              {reply.actions.map((action) => (
                <button className="text-button" type="button" key={action}>
                  {action}
                </button>
              ))}
              <button
                className="text-button"
                type="button"
                onClick={speak}
                aria-pressed={spoken}
              >
                {spoken ? "Speaking…" : "Read aloud"}
              </button>
            </div>
          </>
        ) : null}
      </div>
      <div className="quick-prompts" aria-label="Suggested questions">
        {QUICK_PROMPTS[role].map((prompt) => (
          <button type="button" key={prompt} onClick={() => submit(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
      <form
        className="assistant-form"
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
      >
        <label className="sr-only" htmlFor={`${role}-question`}>
          {COPY[language].ask}
        </label>
        <input
          id={`${role}-question`}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={`${COPY[language].ask}…`}
        />
        <button className="button button-primary" type="submit">
          {COPY[language].send}
        </button>
      </form>
      <p className="privacy-note">
        No prompt leaves this browser. Replies come from the deterministic demo
        library and current simulated stadium state.
      </p>
    </section>
  );
}

function HomeSurface({
  state,
  onEnter,
  onDemo,
}: {
  state: OperationalState;
  onEnter: (role: Role) => void;
  onDemo: () => void;
}) {
  return (
    <main id="main-content">
      <section className="hero">
        <div className="hero-copy">
          <Pill tone="info">FIFA World Cup 2026 · Unity Arena demo</Pill>
          <h1>
            One stadium.
            <br />
            <span>One shared picture.</span>
          </h1>
          <p className="hero-lede">
            OneVenue connects fans, volunteers, accessibility teams, and venue
            operators through a shared, multilingual decision-support layer.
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
            <span>Human approval required</span>
            <span>Local-only media</span>
            <span>WCAG-focused controls</span>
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
                <strong>{state.incidents.filter((i) => i.status !== "resolved").length}</strong>{" "}
                active incident
              </span>
              <span>
                <strong>4/4</strong> lifts ready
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
    </main>
  );
}

function FanSurface({
  state,
  language,
  simpleLanguage,
}: {
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
}) {
  const [profileId, setProfileId] = useState("sofia");
  const profile =
    FAN_PROFILES.find((candidate) => candidate.id === profileId) ??
    FAN_PROFILES[0];
  const rerouted = state.lifts.L2 === "unavailable" && profile.id === "james";

  return (
    <main id="main-content" className="workspace">
      <SectionHeader
        eyebrow="Fan experience"
        title={`Welcome, ${profile.name}`}
        detail={`${profile.seat} · ${profile.currentLocation} · ${profile.note}`}
        action={
          <label className="select-label">
            Demo profile
            <select
              value={profileId}
              onChange={(event) => setProfileId(event.target.value)}
            >
              {FAN_PROFILES.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        }
      />
      {state.alerts.length ? (
        <div className="alert-banner" role="status">
          <span className="alert-symbol">!</span>
          <div>
            <strong>{state.alerts[0].message[language]}</strong>
            <p>{state.alerts[0].audience}</p>
          </div>
          <button type="button" className="text-button">
            View details
          </button>
        </div>
      ) : null}
      <div className="fan-layout">
        <div className="main-column">
          <AssistantPanel
            role="fan"
            state={state}
            language={language}
            simpleLanguage={simpleLanguage}
          />
          <section className="card route-card">
            <div className="card-heading">
              <div>
                <p className="eyebrow">{COPY[language].route}</p>
                <h3>
                  {profile.currentLocation} → {profile.seat}
                </h3>
              </div>
              <Pill tone={rerouted ? "watch" : "good"}>
                {rerouted ? "Rerouted · +4 min" : "Step-free · 12 min"}
              </Pill>
            </div>
            <StadiumMap state={state} />
            <ol className="route-steps">
              <li>
                <span>1</span>
                <div>
                  <strong>Follow the wide blue corridor</strong>
                  <p>Pass Accessibility Desk 03 on your right.</p>
                </div>
              </li>
              <li>
                <span>2</span>
                <div>
                  <strong>
                    Use {rerouted ? "Lift L3" : "Lift L1"} to Level 2
                  </strong>
                  <p>
                    {rerouted
                      ? "Lift L2 is closed; the quiet alternative is clear."
                      : "The lift is available with no reported queue."}
                  </p>
                </div>
              </li>
              <li>
                <span>3</span>
                <div>
                  <strong>Continue to Section 210</strong>
                  <p>An accessibility volunteer is stationed at the entrance.</p>
                </div>
              </li>
            </ol>
          </section>
        </div>
        <aside className="side-column">
          <section className="card countdown-card">
            <p className="eyebrow">Kickoff countdown</p>
            <strong className="countdown">00:25:18</strong>
            <div className="itinerary-line">
              <span>Now</span>
              <b>Green Goal Kitchen</b>
              <small>6 min queue</small>
            </div>
            <div className="itinerary-line">
              <span>+10m</span>
              <b>Walk to your seat</b>
              <small>7–11 min</small>
            </div>
            <div className="itinerary-line">
              <span>+21m</span>
              <b>Arrive at {profile.seat}</b>
              <small>4 min spare</small>
            </div>
          </section>
          <section className="card service-card">
            <div className="card-heading">
              <div>
                <p className="eyebrow">Nearby services</p>
                <h3>Everything within reach</h3>
              </div>
            </div>
            {[
              ["Accessible restroom", "2 min", "Open"],
              ["Assistance desk", "3 min", "Ready"],
              ["Sensory room", "6 min", "Quiet"],
              ["Medical station", "7 min", "Open"],
            ].map(([name, distance, status]) => (
              <div className="service-row" key={name}>
                <span className="service-symbol" aria-hidden="true">
                  +
                </span>
                <div>
                  <strong>{name}</strong>
                  <small>{distance} away</small>
                </div>
                <Pill tone="good">{status}</Pill>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </main>
  );
}

function StaffSurface({
  state,
  language,
  simpleLanguage,
  dispatch,
  onOpenPrivacy,
}: {
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
  dispatch: (action: StadiumAction) => void;
  onOpenPrivacy: () => void;
}) {
  const demoReport =
    "Lift L2 has stopped working and two wheelchair users are waiting.";
  const [description, setDescription] = useState(demoReport);
  const [classified, setClassified] = useState<ReturnType<
    typeof classifyIncident
  > | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const incident = classifyIncident(description, nowIso());
    setClassified(incident);
    dispatch({ type: "REPORT_INCIDENT", incident, now: nowIso() });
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
                <h3>Report what you see</h3>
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
                <button type="button" className="text-button">
                  Open task →
                </button>
              </article>
            ))}
          </section>
          <section className="card shift-card">
            <p className="eyebrow">Shift pulse</p>
            <div>
              <span>Open incidents</span>
              <strong>
                {state.incidents.filter((item) => item.status !== "resolved").length}
              </strong>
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

function AccessibilitySurface({
  state,
  language,
  simpleLanguage,
}: {
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
}) {
  const disrupted = state.lifts.L2 === "unavailable";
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
        {[
          ["Open requests", disrupted ? "2" : "0", disrupted ? "watch" : "good"],
          ["Accessible lifts", disrupted ? "3 / 4" : "4 / 4", disrupted ? "watch" : "good"],
          ["Trained volunteers", "8", "info"],
          ["Sensory room", "12% full", "good"],
        ].map(([label, value, tone]) => (
          <div className="metric-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <Pill tone={tone as "good" | "watch" | "info"}>Live demo</Pill>
          </div>
        ))}
      </div>
      <div className="access-layout">
        <section className="card access-map-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">James Wilson · wheelchair profile</p>
              <h3>Gate C → Section 210</h3>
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
                  <button className="button button-primary" type="button">
                    Publish route
                  </button>
                  <button className="button button-secondary" type="button">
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
          />
        </div>
      </div>
    </main>
  );
}

function CommandSurface({
  state,
  language,
  simpleLanguage,
  dispatch,
}: {
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
  dispatch: (action: StadiumAction) => void;
}) {
  const activeIncidents = state.incidents.filter(
    (incident) => incident.status !== "resolved",
  );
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
              onClick={() =>
                dispatch({ type: "RESET", now: nowIso() })
              }
            >
              Reset scenario
            </button>
            <Pill tone="good">Systems connected</Pill>
          </div>
        }
      />
      <div className="command-metrics">
        {[
          ["Stadium occupancy", "61%", "+4% in 15m", "info"],
          [
            "Busiest zone",
            `${state.zones.north.occupancy}%`,
            state.zones.north.name,
            state.zones.north.status === "congested" ? "danger" : "watch",
          ],
          ["Active incidents", String(activeIncidents.length), "1 high priority", "watch"],
          [
            "Accessible routes",
            state.lifts.L2 === "available" ? "100%" : "92%",
            state.lifts.L2 === "available" ? "All open" : "1 rerouted",
            state.lifts.L2 === "available" ? "good" : "watch",
          ],
          ["Staff available", "34", "8 access trained", "good"],
        ].map(([label, value, detail, tone]) => (
          <div className="metric-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <Pill tone={tone as "good" | "watch" | "danger" | "info"}>
              {detail}
            </Pill>
          </div>
        ))}
      </div>
      <div className="command-grid">
        <section className="card command-map-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Live operating picture</p>
              <h3>Zone load and route status</h3>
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
                  <button className="button button-secondary" type="button">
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
            role="command"
            state={state}
            language={language}
            simpleLanguage={simpleLanguage}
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
          <div className="incident-table" role="table">
            {activeIncidents.map((incident) => (
              <article role="row" key={incident.id}>
                <span>
                  <Pill tone={incident.priority === "high" ? "danger" : "watch"}>
                    {incident.priority}
                  </Pill>
                </span>
                <div>
                  <strong>{incident.category}</strong>
                  <small>{incident.id}</small>
                </div>
                <span>{incident.location}</span>
                <span>{incident.assignedTo ?? "Unassigned"}</span>
                <Pill tone={incident.status === "assigned" ? "info" : "watch"}>
                  {incident.status}
                </Pill>
              </article>
            ))}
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

function AccessibilityPanel({
  preferences,
  onChange,
  onClose,
}: {
  preferences: AccessibilityPreferences;
  onChange: (next: AccessibilityPreferences) => void;
  onClose: () => void;
}) {
  const options = [
    ["highContrast", "High contrast", "Stronger borders and alert colors"],
    ["largeText", "Large text", "Increase interface text size"],
    ["reducedMotion", "Reduced motion", "Remove non-essential transitions"],
    ["simpleLanguage", "Simple language", "Use shorter operational explanations"],
  ] as const;
  return (
    <div className="panel-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="side-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="accessibility-panel-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="panel-head">
          <div>
            <p className="eyebrow">Personalize this interface</p>
            <h2 id="accessibility-panel-title">Accessibility controls</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose}>
            <span aria-hidden="true">×</span>
            <span className="sr-only">Close accessibility controls</span>
          </button>
        </div>
        <div className="preference-list">
          {options.map(([key, label, detail]) => (
            <label className="preference-row" key={key}>
              <span>
                <strong>{label}</strong>
                <small>{detail}</small>
              </span>
              <input
                type="checkbox"
                checked={preferences[key]}
                onChange={(event) =>
                  onChange({ ...preferences, [key]: event.target.checked })
                }
              />
            </label>
          ))}
        </div>
        <div className="panel-info">
          <strong>Built for multiple ways of using the web</strong>
          <p>
            All stadium maps have text alternatives, status does not rely on
            color alone, and critical actions remain keyboard accessible.
          </p>
        </div>
      </section>
    </div>
  );
}

function MediaVault({ onClose }: { onClose: () => void }) {
  const [records, setRecords] = useState<CaptureRecord[]>([]);
  const [usage, setUsage] = useState(0);
  const [status, setStatus] = useState("Nothing is recording.");
  const [recordingKind, setRecordingKind] = useState<CaptureKind | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [selected, setSelected] = useState<CaptureRecord | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function refresh() {
    const [items, total] = await Promise.all([listCaptures(), captureUsage()]);
    setRecords(items);
    setUsage(total);
  }

  useEffect(() => {
    let active = true;
    Promise.all([listCaptures(), captureUsage()])
      .then(([items, total]) => {
        if (!active) return;
        setRecords(items);
        setUsage(total);
      })
      .catch(() => {
        if (active) setStatus("Local storage is unavailable.");
      });
    return () => {
      active = false;
      stopStream();
    };
  }, []);

  function stopStream() {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
  }

  async function persistBlob(
    blob: Blob,
    kind: CaptureKind,
    label: string,
  ) {
    const record: CaptureRecord = {
      id: `${kind}-${Date.now()}`,
      kind,
      label,
      mimeType: blob.type || "application/octet-stream",
      size: blob.size,
      createdAt: nowIso(),
      blob,
    };
    await saveCapture(record);
    await refresh();
    setStatus(`${label} saved only in this browser.`);
  }

  async function startRecording(kind: "audio" | "video") {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error("Media recording is not supported in this browser.");
      }
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: kind === "video" ? { facingMode: "environment" } : false,
      });
      streamRef.current = stream;
      if (kind === "video" && videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        try {
          await persistBlob(
            blob,
            kind,
            kind === "audio" ? "Voice note" : "Local camera clip",
          );
        } catch (error) {
          setStatus(error instanceof Error ? error.message : "Capture failed.");
        } finally {
          stopStream();
          setRecordingKind(null);
        }
      };
      recorder.start();
      setRecordingKind(kind);
      const seconds = kind === "audio" ? 30 : 15;
      setStatus(
        `${kind === "audio" ? "Audio" : "Video"} is recording locally. It will stop after ${seconds} seconds.`,
      );
      stopTimerRef.current = setTimeout(() => recorder.stop(), seconds * 1000);
    } catch (error) {
      stopStream();
      setRecordingKind(null);
      setStatus(
        error instanceof Error
          ? error.message
          : "Permission was not granted.",
      );
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
      setStatus("Finishing the local capture…");
    }
  }

  async function startCamera() {
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
      setStatus("Camera preview is local and is not being recorded.");
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Camera permission was denied.",
      );
    }
  }

  async function saveSnapshot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    context?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    if (blob) {
      try {
        await persistBlob(blob, "photo", "Local camera snapshot");
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Snapshot failed.");
      }
    }
    stopStream();
  }

  function saveLocation() {
    if (!navigator.geolocation) {
      setStatus("Geolocation is unavailable in this browser.");
      return;
    }
    setStatus("Waiting for location permission…");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coarse = {
          latitude: Number(position.coords.latitude.toFixed(3)),
          longitude: Number(position.coords.longitude.toFixed(3)),
          accuracyMeters: Math.round(position.coords.accuracy),
          selectedLandmark: "Unity Arena · Gate C (demo mapping)",
          capturedAt: nowIso(),
          note: "Exact coordinates were used only in memory and were not retained.",
        };
        const blob = new Blob([JSON.stringify(coarse, null, 2)], {
          type: "application/json",
        });
        try {
          await persistBlob(blob, "location", "Coarse location snapshot");
        } catch (error) {
          setStatus(error instanceof Error ? error.message : "Location failed.");
        }
      },
      (error) => setStatus(error.message),
      { enableHighAccuracy: false, maximumAge: 0, timeout: 10000 },
    );
  }

  async function remove(id: string) {
    await deleteCapture(id);
    if (selected?.id === id) setSelected(null);
    await refresh();
    setStatus("Capture deleted from this browser.");
  }

  async function removeAll() {
    await clearCaptures();
    setSelected(null);
    await refresh();
    setStatus("All local media has been deleted.");
  }

  const selectedUrl = useMemo(
    () => (selected ? URL.createObjectURL(selected.blob) : null),
    [selected],
  );
  useEffect(
    () => () => {
      if (selectedUrl) URL.revokeObjectURL(selectedUrl);
    },
    [selectedUrl],
  );

  return (
    <div className="panel-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="side-panel media-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-vault-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="panel-head">
          <div>
            <p className="eyebrow">Privacy center</p>
            <h2 id="media-vault-title">Local media vault</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose}>
            <span aria-hidden="true">×</span>
            <span className="sr-only">Close privacy center</span>
          </button>
        </div>
        <div className="local-only-banner">
          <span aria-hidden="true">⌂</span>
          <div>
            <strong>On this device only</strong>
            <p>
              OneVenue makes no network request with camera, audio, video, or
              location data. Delete any item whenever you choose.
            </p>
          </div>
        </div>
        <div className="storage-meter">
          <div>
            <span>Local storage used</span>
            <strong>
              {bytes(usage)} of {bytes(MAX_CAPTURE_BYTES)}
            </strong>
          </div>
          <div className="bar-track">
            <i
              className="bar-fill bar-normal"
              style={{ width: `${Math.min(100, (usage / MAX_CAPTURE_BYTES) * 100)}%` }}
            />
          </div>
        </div>
        <div className="capture-grid">
          <button
            type="button"
            onClick={() =>
              recordingKind === "audio"
                ? stopRecording()
                : startRecording("audio")
            }
          >
            <span aria-hidden="true">●</span>
            <strong>
              {recordingKind === "audio" ? "Stop audio" : "Record audio"}
            </strong>
            <small>Maximum 30 seconds</small>
          </button>
          <button
            type="button"
            onClick={() =>
              recordingKind === "video"
                ? stopRecording()
                : startRecording("video")
            }
          >
            <span aria-hidden="true">▣</span>
            <strong>
              {recordingKind === "video" ? "Stop video" : "Record video"}
            </strong>
            <small>Maximum 15 seconds</small>
          </button>
          <button type="button" onClick={cameraReady ? saveSnapshot : startCamera}>
            <span aria-hidden="true">⊙</span>
            <strong>{cameraReady ? "Save snapshot" : "Open camera"}</strong>
            <small>Local preview first</small>
          </button>
          <button type="button" onClick={saveLocation}>
            <span aria-hidden="true">⌖</span>
            <strong>Use location</strong>
            <small>Coarse history only</small>
          </button>
        </div>
        <video
          ref={videoRef}
          className={cameraReady ? "camera-preview" : "camera-preview hidden"}
          muted
          playsInline
          aria-label="Local camera preview"
        />
        <p className="capture-status" role="status">
          {status}
        </p>
        {selected && selectedUrl ? (
          <div className="media-preview">
            <div>
              <strong>{selected.label}</strong>
              <button
                className="text-button"
                type="button"
                onClick={() => setSelected(null)}
              >
                Close preview
              </button>
            </div>
            {selected.kind === "audio" ? (
              <audio controls src={selectedUrl}>
                <track kind="captions" />
              </audio>
            ) : selected.kind === "video" ? (
              <video controls src={selectedUrl}>
                <track kind="captions" />
              </video>
            ) : selected.kind === "photo" ? (
              // Blob URL is created locally from a user-owned capture.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selectedUrl} alt="Locally saved camera capture" />
            ) : (
              <pre>{`Coarse location data stored as JSON (${bytes(selected.size)})`}</pre>
            )}
          </div>
        ) : null}
        <div className="vault-list">
          <div className="vault-list-head">
            <h3>Capture history</h3>
            {records.length ? (
              <button className="text-button text-danger" onClick={removeAll}>
                Delete all
              </button>
            ) : null}
          </div>
          {records.length ? (
            records.map((record) => (
              <article key={record.id}>
                <span className="capture-kind">{record.kind.slice(0, 2)}</span>
                <div>
                  <strong>{record.label}</strong>
                  <small>
                    {formatTime(record.createdAt)} · {bytes(record.size)}
                  </small>
                </div>
                <button
                  className="text-button"
                  type="button"
                  onClick={() => setSelected(record)}
                >
                  Preview
                </button>
                <button
                  className="text-button text-danger"
                  type="button"
                  onClick={() => remove(record.id)}
                >
                  Delete
                </button>
              </article>
            ))
          ) : (
            <div className="empty-vault">
              <strong>No local captures yet</strong>
              <p>Permissions are requested only when you choose a capture action.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function GuidedDemo({
  step,
  onAdvance,
  onClose,
}: {
  step: number;
  onAdvance: () => void;
  onClose: () => void;
}) {
  const current = GUIDED_STEPS[step];
  return (
    <aside className="guided-demo" aria-label="Guided demonstration">
      <div className="demo-topline">
        <Pill tone="info">Guided demo</Pill>
        <span>
          Step {step + 1} of {GUIDED_STEPS.length}
        </span>
        <button className="icon-button" type="button" onClick={onClose}>
          <span aria-hidden="true">×</span>
          <span className="sr-only">Close guided demo</span>
        </button>
      </div>
      <div className="demo-progress">
        <i style={{ width: `${((step + 1) / GUIDED_STEPS.length) * 100}%` }} />
      </div>
      <p className="eyebrow">Scene {step + 1}</p>
      <h2>{current.title}</h2>
      <p>{current.detail}</p>
      <button className="button button-primary" type="button" onClick={onAdvance}>
        {step === GUIDED_STEPS.length - 1 ? "Restart demo" : "Next scene"}
      </button>
    </aside>
  );
}

export function OneVenueApp() {
  const [surface, setSurface] = useState<Surface>("home");
  const [state, setState] = useState<OperationalState>(() =>
    createInitialState(),
  );
  const [language, setLanguage] = useState<Language>("en");
  const [preferences, setPreferences] =
    useState<AccessibilityPreferences>(DEFAULT_PREFS);
  const [accessPanel, setAccessPanel] = useState(false);
  const [mediaPanel, setMediaPanel] = useState(false);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    loadOperationalState()
      .then((stored) => {
        if (stored) setState(stored);
      })
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (hydrated) saveOperationalState(state).catch(() => undefined);
  }, [hydrated, state]);

  function dispatch(action: StadiumAction) {
    setState((current) => stadiumReducer(current, action));
  }

  function startDemo() {
    const fresh = createInitialState();
    setState(fresh);
    setDemoStep(0);
    setSurface("fan");
  }

  function advanceDemo() {
    if (demoStep === null) return;
    const next =
      demoStep === GUIDED_STEPS.length - 1 ? 0 : demoStep + 1;
    if (next === 0) {
      setState(createInitialState());
    } else if (next === 2) {
      dispatch({ type: "TRIGGER_LIFT_FAILURE", now: nowIso() });
    } else if (next === 3) {
      const incident = classifyIncident(
        "Lift L2 has stopped working and two wheelchair users are waiting.",
        nowIso(),
      );
      dispatch({ type: "REPORT_INCIDENT", incident, now: nowIso() });
    } else if (next === 5) {
      dispatch({ type: "TRIGGER_GATE_SURGE", now: nowIso() });
    } else if (next === 6) {
      dispatch({ type: "APPROVE_RECOMMENDATION", now: nowIso() });
    }
    setDemoStep(next);
    setSurface(GUIDED_STEPS[next].role as Role);
  }

  async function resetLocalDemo() {
    await clearOperationalState().catch(() => undefined);
    const fresh = createInitialState();
    setState(fresh);
    setSurface("home");
    setDemoStep(null);
  }

  const appClasses = [
    "app-shell",
    preferences.highContrast ? "mode-high-contrast" : "",
    preferences.largeText ? "mode-large-text" : "",
    preferences.reducedMotion ? "mode-reduced-motion" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={appClasses}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="topbar">
        <button
          className="brand"
          type="button"
          onClick={() => setSurface("home")}
          aria-label="OneVenue home"
        >
          <span className="brand-mark" aria-hidden="true">
            1V
          </span>
          <span>
            <strong>OneVenue</strong>
            <small>Unity Arena</small>
          </span>
        </button>
        <nav className="role-nav" aria-label="Role workspaces">
          {(Object.keys(ROLE_META) as Role[]).map((role) => (
            <button
              type="button"
              key={role}
              className={surface === role ? "active" : ""}
              aria-current={surface === role ? "page" : undefined}
              onClick={() => setSurface(role)}
            >
              <span aria-hidden="true">{ROLE_META[role].icon}</span>
              {ROLE_META[role].short}
            </button>
          ))}
        </nav>
        <div className="topbar-actions">
          <Pill tone="info">{COPY[language].demo}</Pill>
          <label className="language-control">
            <span className="sr-only">Assistant language</span>
            <select
              value={language}
              onChange={(event) =>
                setLanguage(event.target.value as Language)
              }
            >
              <option value="en">EN</option>
              <option value="es">ES</option>
              <option value="fr">FR</option>
            </select>
          </label>
          <button
            className="icon-button labeled-icon"
            type="button"
            onClick={() => setMediaPanel(true)}
          >
            <span aria-hidden="true">⌂</span>
            <span>Privacy</span>
          </button>
          <button
            className="icon-button labeled-icon"
            type="button"
            aria-label="Accessibility controls"
            onClick={() => setAccessPanel(true)}
          >
            <span aria-hidden="true">Aa</span>
            <span>Access</span>
          </button>
        </div>
      </header>

      {surface === "home" ? (
        <HomeSurface state={state} onEnter={setSurface} onDemo={startDemo} />
      ) : surface === "fan" ? (
        <FanSurface
          state={state}
          language={language}
          simpleLanguage={preferences.simpleLanguage}
        />
      ) : surface === "staff" ? (
        <StaffSurface
          state={state}
          language={language}
          simpleLanguage={preferences.simpleLanguage}
          dispatch={dispatch}
          onOpenPrivacy={() => setMediaPanel(true)}
        />
      ) : surface === "accessibility" ? (
        <AccessibilitySurface
          state={state}
          language={language}
          simpleLanguage={preferences.simpleLanguage}
        />
      ) : (
        <CommandSurface
          state={state}
          language={language}
          simpleLanguage={preferences.simpleLanguage}
          dispatch={dispatch}
        />
      )}

      <footer>
        <div>
          <strong>OneVenue AI</strong>
          <span>
            Decision-support demo · Not connected to a live venue or emergency
            service
          </span>
        </div>
        <button type="button" className="text-button" onClick={resetLocalDemo}>
          Reset local demo data
        </button>
      </footer>

      {accessPanel ? (
        <AccessibilityPanel
          preferences={preferences}
          onChange={setPreferences}
          onClose={() => setAccessPanel(false)}
        />
      ) : null}
      {mediaPanel ? (
        <MediaVault onClose={() => setMediaPanel(false)} />
      ) : null}
      {demoStep !== null ? (
        <GuidedDemo
          step={demoStep}
          onAdvance={advanceDemo}
          onClose={() => setDemoStep(null)}
        />
      ) : null}
    </div>
  );
}
