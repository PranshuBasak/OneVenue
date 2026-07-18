import type { CaptureKind } from "./types";

export function formatTime(iso: string, locale = "en") {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function createCaptureId(
  kind: CaptureKind,
  timestamp = Date.now(),
  entropy = Math.random(),
) {
  return `${kind}-${timestamp}-${entropy.toString(36).slice(2, 8)}`;
}
