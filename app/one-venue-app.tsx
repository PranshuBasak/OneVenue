"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_PREFERENCES,
  ROLE_META,
  type Surface,
} from "./app-config";
import { AccessibilityPanel } from "./components/accessibility-panel";
import { GuidedDemo } from "./components/guided-demo";
import { MediaVault } from "./components/media-vault";
import { Pill } from "./components/stadium-ui";
import { useDialogOpener } from "./hooks/use-dialog-opener";
import { useOperationalState } from "./hooks/use-operational-state";
import { AccessibilitySurface } from "./surfaces/accessibility-surface";
import { CommandSurface } from "./surfaces/command-surface";
import { FanSurface } from "./surfaces/fan-surface";
import { HomeSurface } from "./surfaces/home-surface";
import { StaffSurface } from "./surfaces/staff-surface";
import { classifyIncident } from "@/lib/engine";
import { nowIso } from "@/lib/format";
import { COPY, GUIDED_STEPS, createInitialState } from "@/lib/mock-data";
import { resolveAssistantAction } from "@/lib/operational-actions";
import { clearOperationalState } from "@/lib/storage";
import type {
  AccessibilityPreferences,
  Language,
  OperationalState,
  Role,
  StadiumAction,
} from "@/lib/types";

function surfaceFromHash(hash: string): Surface {
  const requested = hash.replace(/^#/, "");
  return requested === "fan" ||
    requested === "staff" ||
    requested === "accessibility" ||
    requested === "command"
    ? requested
    : "home";
}

function RoleNavigation({
  surface,
  mobile = false,
  onNavigate,
}: {
  surface: Surface;
  mobile?: boolean;
  onNavigate: (role: Role) => void;
}) {
  return (
    <nav
      className={mobile ? "mobile-role-nav" : "role-nav"}
      aria-label={mobile ? "Mobile role workspaces" : "Role workspaces"}
    >
      {(Object.keys(ROLE_META) as Role[]).map((role) => (
        <button
          type="button"
          key={role}
          className={surface === role ? "active" : ""}
          aria-current={surface === role ? "page" : undefined}
          onClick={() => onNavigate(role)}
        >
          <span aria-hidden="true">{ROLE_META[role].icon}</span>
          {ROLE_META[role].short}
        </button>
      ))}
    </nav>
  );
}

function Workspace({
  surface,
  state,
  language,
  preferences,
  dispatch,
  onNavigate,
  onStartDemo,
  onOpenPrivacy,
  onAssistantAction,
  onStatus,
  demoStep,
}: {
  surface: Surface;
  state: OperationalState;
  language: Language;
  preferences: AccessibilityPreferences;
  dispatch: (action: StadiumAction) => void;
  onNavigate: (surface: Surface) => void;
  onStartDemo: () => void;
  onOpenPrivacy: () => void;
  onAssistantAction: (action: string) => void;
  onStatus: (message: string) => void;
  demoStep: number | null;
}) {
  if (surface === "home") {
    return (
      <HomeSurface
        state={state}
        onEnter={onNavigate}
        onDemo={onStartDemo}
      />
    );
  }

  const shared = {
    state,
    language,
    simpleLanguage: preferences.simpleLanguage,
    onAssistantAction,
  };

  if (surface === "fan") {
    return (
      <FanSurface
        key={demoStep === 4 ? "fan-james" : "fan-default"}
        {...shared}
        initialProfileId={demoStep === 4 ? "james" : undefined}
      />
    );
  }
  if (surface === "staff") {
    return (
      <StaffSurface
        {...shared}
        dispatch={dispatch}
        onOpenPrivacy={onOpenPrivacy}
        onStatus={onStatus}
      />
    );
  }
  if (surface === "accessibility") {
    return (
      <AccessibilitySurface
        {...shared}
        dispatch={dispatch}
        onStatus={onStatus}
      />
    );
  }
  return (
    <CommandSurface
      {...shared}
      dispatch={dispatch}
      onStatus={onStatus}
      assistantPrompt={
        demoStep === 7
          ? "Summarize what the next shift should know."
          : undefined
      }
    />
  );
}

export function OneVenueApp() {
  const [surface, setSurface] = useState<Surface>("home");
  const { state, dispatch, replaceState } = useOperationalState();
  const [language, setLanguage] = useState<Language>("en");
  const [preferences, setPreferences] =
    useState<AccessibilityPreferences>(DEFAULT_PREFERENCES);
  const [accessPanel, setAccessPanel] = useState(false);
  const [mediaPanel, setMediaPanel] = useState(false);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mediaDialog = useDialogOpener(() => setMediaPanel(true));
  const accessDialog = useDialogOpener(() => setAccessPanel(true));

  useEffect(() => {
    const syncSurface = () => setSurface(surfaceFromHash(window.location.hash));
    syncSurface();
    window.addEventListener("hashchange", syncSurface);
    window.addEventListener("popstate", syncSurface);
    return () => {
      window.removeEventListener("hashchange", syncSurface);
      window.removeEventListener("popstate", syncSurface);
    };
  }, []);

  useEffect(
    () => () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    },
    [],
  );

  function navigate(next: Surface) {
    const hash = next === "home" ? "" : `#${next}`;
    const current = `${window.location.pathname}${window.location.hash}`;
    const destination = `${window.location.pathname}${hash}`;
    if (current !== destination) {
      window.history.pushState(null, "", destination);
    }
    setSurface(next);
    window.scrollTo({
      top: 0,
      behavior: preferences.reducedMotion ? "auto" : "smooth",
    });
  }

  function announce(message: string) {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setFeedback("");
    feedbackTimerRef.current = setTimeout(() => setFeedback(message), 10);
  }

  async function handleAssistantAction(action: string) {
    const effect = resolveAssistantAction(action);
    if (effect.targetRole) navigate(effect.targetRole);
    if (effect.operation) {
      dispatch({ type: effect.operation, now: nowIso() });
    }

    let message = effect.message;
    if (effect.clipboardText) {
      try {
        if (!navigator.clipboard) throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(effect.clipboardText);
      } catch {
        message =
          "The draft is ready, but this browser did not allow clipboard access.";
      }
    }
    announce(message);
  }

  function startDemo() {
    replaceState(createInitialState());
    setDemoStep(0);
    navigate("fan");
  }

  function advanceDemo() {
    if (demoStep === null) return;
    const next =
      demoStep === GUIDED_STEPS.length - 1 ? 0 : demoStep + 1;

    if (next === 0) {
      replaceState(createInitialState());
    } else if (next === 2) {
      dispatch({ type: "TRIGGER_LIFT_FAILURE", now: nowIso() });
    } else if (next === 3) {
      const now = nowIso();
      const incident = classifyIncident(
        "Lift L2 has stopped working and two wheelchair users are waiting.",
        now,
      );
      dispatch({ type: "REPORT_INCIDENT", incident, now });
    } else if (next === 5) {
      dispatch({ type: "TRIGGER_GATE_SURGE", now: nowIso() });
    } else if (next === 6) {
      dispatch({ type: "APPROVE_RECOMMENDATION", now: nowIso() });
    }

    setDemoStep(next);
    navigate(GUIDED_STEPS[next].role);
  }

  async function resetLocalDemo() {
    await clearOperationalState().catch(() => undefined);
    replaceState(createInitialState());
    navigate("home");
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
      <div data-app-content>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <header className="topbar">
          <button
            className="brand"
            type="button"
            onClick={() => navigate("home")}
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
          <RoleNavigation surface={surface} onNavigate={navigate} />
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
              aria-label="Privacy center"
              onClick={(event) => mediaDialog.open(event.currentTarget)}
            >
              <span aria-hidden="true">⌂</span>
              <span>Privacy</span>
            </button>
            <button
              className="icon-button labeled-icon"
              type="button"
              aria-label="Accessibility controls"
              onClick={(event) => accessDialog.open(event.currentTarget)}
            >
              <span aria-hidden="true">Aa</span>
              <span>Access</span>
            </button>
          </div>
        </header>

        <Workspace
          surface={surface}
          state={state}
          language={language}
          preferences={preferences}
          dispatch={dispatch}
          onNavigate={navigate}
          onStartDemo={startDemo}
          onOpenPrivacy={() => mediaDialog.open()}
          onAssistantAction={handleAssistantAction}
          onStatus={announce}
          demoStep={demoStep}
        />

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
        <RoleNavigation
          mobile
          surface={surface}
          onNavigate={navigate}
        />
        <p className="app-toast" role="status" aria-live="polite">
          {feedback}
        </p>
      </div>

      {accessPanel ? (
        <AccessibilityPanel
          preferences={preferences}
          returnFocusRef={accessDialog.returnFocusRef}
          onChange={setPreferences}
          onClose={() => setAccessPanel(false)}
        />
      ) : null}
      {mediaPanel ? (
        <MediaVault
          returnFocusRef={mediaDialog.returnFocusRef}
          onClose={() => setMediaPanel(false)}
        />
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

export { surfaceFromHash };
