import type { AccessibilityPreferences, Role } from "@/lib/types";

export type Surface = Role | "home";

export const ROLE_META: Record<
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

export const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  highContrast: false,
  largeText: false,
  reducedMotion: false,
  simpleLanguage: false,
};
