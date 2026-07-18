import { describe, expect, it } from "vitest";
import {
  createCaptureId,
  formatBytes,
  formatTime,
  nowIso,
} from "@/lib/format";

describe("shared formatting utilities", () => {
  it.each([
    [0, "0 B"],
    [1023, "1023 B"],
    [1024, "1.0 KB"],
    [1536, "1.5 KB"],
    [1024 * 1024, "1.0 MB"],
  ])("formats %i bytes as %s", (value, expected) => {
    expect(formatBytes(value)).toBe(expected);
  });

  it("creates deterministic capture identifiers when inputs are supplied", () => {
    expect(createCaptureId("audio", 1234, 0.5)).toBe("audio-1234-i");
  });

  it("returns valid ISO timestamps and localized times", () => {
    expect(Number.isNaN(Date.parse(nowIso()))).toBe(false);
    expect(formatTime("2026-06-15T12:30:00.000Z")).toMatch(/\d/);
  });
});
