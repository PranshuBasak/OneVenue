import type { Surface } from "../app-config";
import { AccessibilitySurface } from "../surfaces/accessibility-surface";
import { CommandSurface } from "../surfaces/command-surface";
import { FanSurface } from "../surfaces/fan-surface";
import { HomeSurface } from "../surfaces/home-surface";
import { StaffSurface } from "../surfaces/staff-surface";
import type {
  AccessibilityPreferences,
  Language,
  OperationalState,
  StadiumAction,
} from "@/lib/types";

export function WorkspaceRouter({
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
