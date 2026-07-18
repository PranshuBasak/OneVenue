"use client";

import { useState } from "react";
import { AssistantPanel } from "../components/assistant-panel";
import { Pill, SectionHeader, StadiumMap } from "../components/stadium-ui";
import { formatTime } from "@/lib/format";
import { COPY, FAN_PROFILES } from "@/lib/mock-data";
import type { Language, OperationalState } from "@/lib/types";

type RoutePlan = {
  duration: string;
  label: string;
  steps: Array<readonly [string, string]>;
};

function getRoutePlan(profileId: string, liftL2Unavailable: boolean): RoutePlan {
  if (profileId === "james") {
    return {
      duration: liftL2Unavailable ? "16 min" : "12 min",
      label: liftL2Unavailable ? "Rerouted · +4 min" : "Step-free route",
      steps: [
        [
          "Follow the wide blue corridor",
          "Pass Accessibility Desk 03 on your right.",
        ],
        [
          `Use ${liftL2Unavailable ? "Lift L3" : "Lift L2"} to Level 2`,
          liftL2Unavailable
            ? "Lift L2 is closed; the quiet alternative is clear."
            : "The lift is available with no reported queue.",
        ],
        [
          "Continue to Section 210",
          "An accessibility volunteer is stationed at the entrance.",
        ],
      ],
    };
  }

  if (profileId === "camille") {
    return {
      duration: "9 min",
      label: "Quiet route",
      steps: [
        [
          "Leave the North Gate queue to your left",
          "Follow the purple quiet-route signs.",
        ],
        [
          "Use the low-sensory inner corridor",
          "Lighting and announcements are reduced here.",
        ],
        [
          "Continue to Section 105",
          "The sensory room remains six minutes away.",
        ],
      ],
    };
  }

  return {
    duration: "11 min",
    label: "Fastest low-queue route",
    steps: [
      [
        "Follow East Concourse signs",
        "Continue past Green Goal Kitchen.",
      ],
      [
        "Use the central ramp to Level 1",
        "The ramp is open with light footfall.",
      ],
      [
        "Continue to Section 118",
        "Your entrance is beside Block 117.",
      ],
    ],
  };
}

export function FanSurface({
  state,
  language,
  simpleLanguage,
  onAssistantAction,
  initialProfileId,
}: {
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
  onAssistantAction: (action: string) => void;
  initialProfileId?: string;
}) {
  const [profileId, setProfileId] = useState(initialProfileId ?? "sofia");
  const [alertExpanded, setAlertExpanded] = useState(false);

  const profile =
    FAN_PROFILES.find((candidate) => candidate.id === profileId) ??
    FAN_PROFILES[0];
  const rerouted = state.lifts.L2 === "unavailable" && profile.id === "james";
  const routePlan = getRoutePlan(profile.id, rerouted);
  const currentAlert = state.alerts[0];

  return (
    <main id="main-content" className="workspace">
      <SectionHeader
        eyebrow="Fan experience"
        title={`Welcome, ${profile.name}`}
        detail={`${profile.seat} · ${profile.currentLocation} · ${profile.note}`}
        action={
          <>
            <label className="select-label" htmlFor="fan-profile-select">
              Demo profile
            </label>
            <select
              id="fan-profile-select"
              value={profileId}
              onChange={(event) => setProfileId(event.target.value)}
            >
              {FAN_PROFILES.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </>
        }
      />
      {currentAlert ? (
        <div className="alert-banner" role="status">
          <span className="alert-symbol">!</span>
          <div>
            <strong>{currentAlert.message[language]}</strong>
            <p>{currentAlert.audience}</p>
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() => setAlertExpanded((current) => !current)}
            aria-expanded={alertExpanded}
          >
            {alertExpanded ? "Hide details" : "View details"}
          </button>
        </div>
      ) : null}
      {alertExpanded && currentAlert ? (
        <div className="alert-detail" role="region" aria-label="Alert details">
          <strong>
            {currentAlert.severity.toUpperCase()} · {currentAlert.id}
          </strong>
          <p>
            Issued {formatTime(currentAlert.createdAt)} for{" "}
            {currentAlert.audience}. Follow the updated route below or request
            assistance.
          </p>
        </div>
      ) : null}
      <div className="fan-layout">
        <div className="main-column">
          <AssistantPanel
            role="fan"
            state={state}
            language={language}
            simpleLanguage={simpleLanguage}
            onAction={onAssistantAction}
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
                {routePlan.label} · {routePlan.duration}
              </Pill>
            </div>
            <StadiumMap state={state} />
            <ol className="route-steps">
              {routePlan.steps.map(([title, detail], index) => (
                <li key={title}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{title}</strong>
                    <p>{detail}</p>
                  </div>
                </li>
              ))}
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

export { getRoutePlan };
