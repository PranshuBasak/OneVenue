import { beforeEach, describe, expect, it } from "vitest";
import {
  captureUsage,
  clearCaptures,
  clearOperationalState,
  listCaptures,
  loadOperationalState,
  saveCapture,
  saveOperationalState,
} from "@/lib/storage";
import { createInitialState } from "@/lib/mock-data";

describe("device-local persistence", () => {
  beforeEach(async () => {
    await Promise.all([clearCaptures(), clearOperationalState()]);
  });

  it("stores media blobs in IndexedDB and reports their local size", async () => {
    const blob = new Blob(["private local note"], { type: "text/plain" });
    await saveCapture({
      id: "audio-test",
      kind: "audio",
      label: "Test voice note",
      mimeType: blob.type,
      size: blob.size,
      createdAt: "2026-07-18T12:00:00.000Z",
      blob,
    });

    const records = await listCaptures();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: "audio-test",
      kind: "audio",
      label: "Test voice note",
    });
    expect(await captureUsage()).toBe(blob.size);
  });

  it("persists and restores the connected operational state", async () => {
    const state = createInitialState("2026-07-18T12:00:00.000Z");
    await saveOperationalState(state);

    await expect(loadOperationalState()).resolves.toMatchObject({
      scenario: "normal",
      lifts: { L2: "available" },
    });
  });
});
