import { describe, expect, it } from "vitest";

function luminance(hex: string) {
  const channels = hex
    .replace("#", "")
    .match(/.{2}/g)!
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.03928
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return (
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  );
}

function contrast(foreground: string, background: string) {
  const light = Math.max(luminance(foreground), luminance(background));
  const dark = Math.min(luminance(foreground), luminance(background));
  return (light + 0.05) / (dark + 0.05);
}

describe("WCAG color tokens", () => {
  it("keeps secondary body text above the AA normal-text threshold", () => {
    expect(contrast("#526a71", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps teal action text above the AA normal-text threshold", () => {
    expect(contrast("#006b63", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });
});
