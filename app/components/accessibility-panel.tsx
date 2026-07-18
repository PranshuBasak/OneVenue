import { AccessibleDialog } from "./accessible-dialog";
import type { AccessibilityPreferences } from "@/lib/types";
import type { RefObject } from "react";

const OPTIONS = [
  ["highContrast", "High contrast", "Stronger borders and alert colors"],
  ["largeText", "Large text", "Increase interface text size"],
  ["reducedMotion", "Reduced motion", "Remove non-essential transitions"],
  [
    "simpleLanguage",
    "Simple language",
    "Use shorter operational explanations",
  ],
] as const;

export function AccessibilityPanel({
  preferences,
  returnFocusRef,
  onChange,
  onClose,
}: {
  preferences: AccessibilityPreferences;
  returnFocusRef?: RefObject<HTMLElement | null>;
  onChange: (next: AccessibilityPreferences) => void;
  onClose: () => void;
}) {
  return (
    <AccessibleDialog
      titleId="accessibility-panel-title"
      returnFocusRef={returnFocusRef}
      onClose={onClose}
    >
      <div className="panel-head">
        <div>
          <p className="eyebrow">Personalize this interface</p>
          <h2 id="accessibility-panel-title">Accessibility controls</h2>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={onClose}
          data-dialog-initial-focus
          aria-label="Close accessibility controls"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <div className="preference-list">
        {OPTIONS.map(([key, label, detail]) => (
          <label className="preference-row" key={key} htmlFor={`pref-${key}`}>
            <span>
              <strong>{label}</strong>
              <small>{detail}</small>
            </span>
            <input
              id={`pref-${key}`}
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
    </AccessibleDialog>
  );
}
