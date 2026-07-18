import { fireEvent, render, screen, waitFor, renderHook, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MediaVault } from "@/app/components/media-vault";
import { useMediaVault } from "@/app/hooks/use-media-vault";
import { clearCaptures, saveCapture } from "@/lib/storage";

type RecorderEvent = { data: Blob };

class MockMediaRecorder {
  static instances: MockMediaRecorder[] = [];
  state: RecordingState = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((event: RecorderEvent) => void) | null = null;
  onstop: (() => void) | null = null;

  constructor(
    _stream: MediaStream,
    options?: MediaRecorderOptions,
  ) {
    if (options?.videoBitsPerSecond) this.mimeType = "video/webm";
    MockMediaRecorder.instances.push(this);
  }

  start() {
    this.state = "recording";
  }

  stop() {
    this.state = "inactive";
    this.ondataavailable?.({
      data: new Blob(["local media"], { type: this.mimeType }),
    });
    this.onstop?.();
  }
}

function createStream() {
  return {
    getTracks: () => [{ stop: vi.fn() }],
  } as unknown as MediaStream;
}

function renderVault(onClose = vi.fn()) {
  render(<MediaVault onClose={onClose} />);
  return onClose;
}

beforeEach(async () => {
  await clearCaptures();
  MockMediaRecorder.instances = [];
  Object.defineProperty(window, "MediaRecorder", {
    configurable: true,
    value: MockMediaRecorder,
  });
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue(createStream()) },
  });
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => "blob:onevenue-preview"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("local media vault", () => {
  it("records, captions, previews, and deletes an audio capture", async () => {
    renderVault();
    fireEvent.change(
      screen.getByLabelText(/optional local caption or description/i),
      { target: { value: "Lift L2 volunteer note" } },
    );
    fireEvent.click(screen.getByRole("button", { name: /^record audio/i }));
    fireEvent.click(
      await screen.findByRole("button", { name: /^stop audio/i }),
    );

    expect(
      await screen.findByText(/voice note saved only in this browser/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Lift L2 volunteer note")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^preview$/i }));
    expect(
      screen.getByLabelText("Lift L2 volunteer note"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /close preview/i }));
    expect(URL.revokeObjectURL).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(
      await screen.findByText(/capture deleted from this browser/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/no local captures yet/i)).toBeInTheDocument();
  });

  it("records video and prevents conflicting controls until it stops", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    renderVault();

    fireEvent.click(screen.getByRole("button", { name: /^record video/i }));
    const stopVideo = await screen.findByRole("button", {
      name: /^stop video/i,
    });
    expect(
      screen.getByRole("button", { name: /^record audio/i }),
    ).toBeDisabled();
    fireEvent.click(stopVideo);

    expect(
      await screen.findByText(/local camera clip saved only in this browser/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Local camera clip", { selector: "strong" }),
    ).toBeInTheDocument();
  });

  it("opens a local camera, saves a bounded snapshot, and stops the stream", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", {
      configurable: true,
      get: () => 1920,
    });
    Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", {
      configurable: true,
      get: () => 1080,
    });
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value: () => ({ drawImage: vi.fn() }),
    });
    Object.defineProperty(HTMLCanvasElement.prototype, "toBlob", {
      configurable: true,
      value: (callback: BlobCallback) =>
        callback(new Blob(["photo"], { type: "image/jpeg" })),
    });
    renderVault();

    fireEvent.click(screen.getByRole("button", { name: /^open camera/i }));
    expect(
      await screen.findByText(/camera preview is local/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^save snapshot/i }));

    expect(
      await screen.findByText(/local camera snapshot saved only/i),
    ).toBeInTheDocument();
  });

  it("stores only coarse location data and requires confirmation before clearing", async () => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (
          success: PositionCallback,
        ) =>
          success({
            coords: {
              latitude: 28.613939,
              longitude: 77.209021,
              accuracy: 17.6,
            },
            timestamp: Date.now(),
          } as GeolocationPosition),
      },
    });
    renderVault();

    fireEvent.click(screen.getByRole("button", { name: /use location/i }));
    expect(
      await screen.findByText(/coarse location snapshot saved only/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^preview$/i }));
    expect(screen.getByText(/coarse location data stored as json/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /close preview/i }));

    fireEvent.click(screen.getByRole("button", { name: /^delete all$/i }));
    expect(screen.getByText(/press delete all again/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /confirm delete all/i }),
    );
    await waitFor(() =>
      expect(screen.getByText(/no local captures yet/i)).toBeInTheDocument(),
    );
  });

  it("handles denied camera and location permissions and cleans up on close", async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (
          _success: PositionCallback,
          error: PositionErrorCallback,
        ) =>
          error({
            code: 1,
            message: "Denied",
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          }),
      },
    });
    const onClose = renderVault();

    fireEvent.click(screen.getByRole("button", { name: /^open camera/i }));
    expect(
      await screen.findByText(/camera permission was denied/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /use location/i }));
    expect(
      await screen.findByText(/location permission was denied/i),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /close privacy center/i }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("previews video and photo captures", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", {
      configurable: true,
      get: () => 1920,
    });
    Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", {
      configurable: true,
      get: () => 1080,
    });
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value: () => ({ drawImage: vi.fn() }),
    });
    Object.defineProperty(HTMLCanvasElement.prototype, "toBlob", {
      configurable: true,
      value: (callback: BlobCallback) =>
        callback(new Blob(["photo"], { type: "image/jpeg" })),
    });

    renderVault();

    // 1. Record a video and preview it
    fireEvent.click(screen.getByRole("button", { name: /^record video/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^stop video/i }));
    const savedMsg = await screen.findByText(/local camera clip saved only in this browser/i);
    expect(savedMsg).toBeInTheDocument();

    const previewButtons = screen.getAllByRole("button", { name: /^preview$/i });
    fireEvent.click(previewButtons[0]);
    expect(screen.getByLabelText("Local video capture")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /close preview/i }));

    // 2. Open camera, save snapshot, and preview it
    fireEvent.click(screen.getByRole("button", { name: /^open camera/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^save snapshot/i }));
    expect(await screen.findByText(/local camera snapshot saved/i)).toBeInTheDocument();

    const newPreviewButtons = screen.getAllByRole("button", { name: /^preview$/i });
    fireEvent.click(newPreviewButtons[0]); // Most recent is first
    expect(screen.getByAltText("Locally saved camera capture")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /close preview/i }));
  });

  it("handles storage limit failure when saving location", async () => {
    // Fill up the storage to 100 MB
    for (let i = 0; i < 10; i++) {
      const blob = new Blob([new Uint8Array(10 * 1024 * 1024)]);
      await saveCapture({
        id: `fill-${i}`,
        kind: "video",
        label: `Fill ${i}`,
        mimeType: "video/webm",
        size: blob.size,
        createdAt: `2026-07-18T12:00:${10 + i}.000Z`,
        blob,
      });
    }

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) =>
          success({
            coords: {
              latitude: 28.6139,
              longitude: 77.2090,
              accuracy: 15,
            },
            timestamp: Date.now(),
          } as GeolocationPosition),
      },
    });

    renderVault();
    fireEvent.click(screen.getByRole("button", { name: /use location/i }));
    expect(
      await screen.findByText(/local media limit would be exceeded/i),
    ).toBeInTheDocument();
  });

  it("closes the vault while recording is in progress and stops the recorder", async () => {
    const onClose = renderVault();
    fireEvent.click(screen.getByRole("button", { name: /^record audio/i }));
    await screen.findByRole("button", { name: /^stop audio/i });

    fireEvent.click(screen.getByRole("button", { name: /close privacy center/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it("automatically stops recording after the timeout", async () => {
    vi.useFakeTimers();
    renderVault();
    fireEvent.click(screen.getByRole("button", { name: /^record audio/i }));

    vi.advanceTimersByTime(30000);
    await vi.runAllTimersAsync();
    expect(
      screen.getByText(/voice note saved only in this browser/i),
    ).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("handles capture conflict states and snapshot saving failure", async () => {
    for (let i = 0; i < 10; i++) {
      const blob = new Blob([new Uint8Array(10 * 1024 * 1024)]);
      await saveCapture({
        id: `fill-snap-${i}`,
        kind: "video",
        label: `Fill ${i}`,
        mimeType: "video/webm",
        size: blob.size,
        createdAt: `2026-07-18T12:00:${10 + i}.000Z`,
        blob,
      });
    }

    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", {
      configurable: true,
      get: () => 1920,
    });
    Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", {
      configurable: true,
      get: () => 1080,
    });
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value: () => ({ drawImage: vi.fn() }),
    });
    Object.defineProperty(HTMLCanvasElement.prototype, "toBlob", {
      configurable: true,
      value: (callback: BlobCallback) =>
        callback(new Blob(["photo"], { type: "image/jpeg" })),
    });

    renderVault();

    const { result } = renderHook(() => useMediaVault(vi.fn()));

    // 1. Start audio recording
    await act(async () => {
      await result.current.startRecording("audio");
    });
    expect(result.current.busy).toBe(true);

    // 2. Try starting camera while busy (conflicts)
    await act(async () => {
      await result.current.startCamera();
    });
    expect(result.current.status).toContain("Finish the current capture before opening the camera");

    // 3. Try saving location while busy (conflicts)
    await act(async () => {
      result.current.saveLocation();
    });
    expect(result.current.status).toContain("Finish the current capture before saving location");

    // 4. Try starting recording while busy (conflicts)
    await act(async () => {
      await result.current.startRecording("video");
    });
    expect(result.current.status).toContain("Finish the current capture before starting another");

    // Stop recording to clear busy state
    await act(async () => {
      result.current.stopRecording();
    });
    await waitFor(() => expect(result.current.busy).toBe(false));

    // 5. Open camera and test snapshot quota failure
    const mockVideo = document.createElement("video");
    Object.defineProperty(mockVideo, "videoWidth", { value: 1920 });
    Object.defineProperty(mockVideo, "videoHeight", { value: 1080 });
    result.current.videoRef.current = mockVideo;

    await act(async () => {
      await result.current.startCamera();
    });
    expect(result.current.cameraReady).toBe(true);

    await act(async () => {
      await result.current.saveSnapshot();
    });
    expect(result.current.status).toContain("local media limit would be exceeded");
  });

  it("handles loading captures failure when indexedDB fails on mount", async () => {
    const originalOpen = indexedDB.open;
    indexedDB.open = () => {
      throw new Error("DB open error");
    };

    const { result } = renderHook(() => useMediaVault(vi.fn()));
    await waitFor(() => expect(result.current.status).toContain("Local storage is unavailable"));

    indexedDB.open = originalOpen;
  });

  it("handles unmount cleanup while recording is active", async () => {
    const { result, unmount } = renderHook(() => useMediaVault(vi.fn()));
    await act(async () => {
      await result.current.startRecording("audio");
    });
    expect(result.current.busy).toBe(true);

    // Unmount hook while recording to cover cleanup logic
    unmount();
  });

  it("handles missing browser media API support", async () => {
    const { result } = renderHook(() => useMediaVault(vi.fn()));
    const originalMediaDevices = navigator.mediaDevices;
    // @ts-expect-error bypass read-only/missing mediaDevices
    delete navigator.mediaDevices;

    await act(async () => {
      await result.current.startRecording("audio");
    });
    expect(result.current.status).toContain("Media recording is not supported");

    // Restore
    Object.defineProperty(navigator, "mediaDevices", {
      value: originalMediaDevices,
      configurable: true,
    });
  });

  it("handles per-item size limit validation on capture save", async () => {
    const { result } = renderHook(() => useMediaVault(vi.fn()));
    const OriginalBlob = globalThis.Blob;
    globalThis.Blob = class extends OriginalBlob {
      get size() {
        return 11 * 1024 * 1024;
      }
    };

    await act(async () => {
      await result.current.startRecording("audio");
    });
    await act(async () => {
      result.current.stopRecording();
    });
    await waitFor(() => expect(result.current.status).toContain("exceeds the 10 MB per-item limit"));

    globalThis.Blob = OriginalBlob;
  });
});
