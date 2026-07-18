import { beforeEach, describe, expect, it } from "vitest";
import {
  captureUsage,
  clearCaptures,
  clearOperationalState,
  listCaptures,
  deleteCapture,
  MAX_CAPTURE_ITEM_BYTES,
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

  it("deletes individual captures and clears the remaining vault", async () => {
    for (const id of ["first", "second"]) {
      const blob = new Blob([id], { type: "text/plain" });
      await saveCapture({
        id,
        kind: "audio",
        label: id,
        mimeType: blob.type,
        size: blob.size,
        createdAt: `2026-07-18T12:00:0${id === "first" ? "1" : "2"}.000Z`,
        blob,
      });
    }
    await deleteCapture("first");
    expect((await listCaptures()).map((item) => item.id)).toEqual(["second"]);
    await clearCaptures();
    await expect(listCaptures()).resolves.toEqual([]);
  });

  it("rejects an oversized capture before writing it", async () => {
    const blob = new Blob([new Uint8Array(MAX_CAPTURE_ITEM_BYTES + 1)]);
    await expect(
      saveCapture({
        id: "too-large",
        kind: "video",
        label: "Oversized",
        mimeType: "video/webm",
        size: blob.size,
        createdAt: "2026-07-18T12:00:00.000Z",
        blob,
      }),
    ).rejects.toThrow(/10 MB per-item limit/i);
    await expect(listCaptures()).resolves.toEqual([]);
  });
});
