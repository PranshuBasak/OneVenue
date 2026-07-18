"use client";

import { AccessibleDialog } from "./accessible-dialog";
import { useMediaVault } from "../hooks/use-media-vault";
import { formatBytes, formatTime } from "@/lib/format";
import { MAX_CAPTURE_BYTES } from "@/lib/storage";
import type { RefObject } from "react";

export function MediaVault({
  returnFocusRef,
  onClose,
}: {
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const {
    busy,
    cameraReady,
    closeVault,
    confirmDeleteAll,
    description,
    records,
    recordingKind,
    remove,
    removeAll,
    saveLocation,
    saveSnapshot,
    selected,
    selectedUrl,
    setDescription,
    setSelected,
    startCamera,
    startRecording,
    status,
    stopRecording,
    usage,
    videoRef,
  } = useMediaVault(onClose);

  return (
    <AccessibleDialog
      titleId="media-vault-title"
      className="media-panel"
      returnFocusRef={returnFocusRef}
      onClose={closeVault}
    >
      <div className="panel-head">
        <div>
          <p className="eyebrow">Privacy center</p>
          <h2 id="media-vault-title">Local media vault</h2>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={closeVault}
          data-dialog-initial-focus
        >
          <span aria-hidden="true">×</span>
          <span className="sr-only">Close privacy center</span>
        </button>
      </div>
      <div className="local-only-banner">
        <span aria-hidden="true">⌂</span>
        <div>
          <strong>On this device only</strong>
          <p>
            OneVenue makes no network request with camera, audio, video, or
            location data. Delete any item whenever you choose.
          </p>
        </div>
      </div>
      <div className="storage-meter">
        <div>
          <span>Local storage used</span>
          <strong>
            {formatBytes(usage)} of {formatBytes(MAX_CAPTURE_BYTES)}
          </strong>
        </div>
        <div className="bar-track">
          <i
            className="bar-fill bar-normal"
            style={{
              width: `${Math.min(
                100,
                (usage / MAX_CAPTURE_BYTES) * 100,
              )}%`,
            }}
          />
        </div>
      </div>
      <div className="capture-grid">
        <button
          type="button"
          disabled={busy && recordingKind !== "audio"}
          onClick={() =>
            recordingKind === "audio"
              ? stopRecording()
              : startRecording("audio")
          }
        >
          <span aria-hidden="true">●</span>
          <strong>
            {recordingKind === "audio" ? "Stop audio" : "Record audio"}
          </strong>
          <small>Maximum 30 seconds</small>
        </button>
        <button
          type="button"
          disabled={busy && recordingKind !== "video"}
          onClick={() =>
            recordingKind === "video"
              ? stopRecording()
              : startRecording("video")
          }
        >
          <span aria-hidden="true">▣</span>
          <strong>
            {recordingKind === "video" ? "Stop video" : "Record video"}
          </strong>
          <small>Maximum 15 seconds</small>
        </button>
        <button
          type="button"
          disabled={busy && !cameraReady}
          onClick={cameraReady ? saveSnapshot : startCamera}
        >
          <span aria-hidden="true">⊙</span>
          <strong>
            {cameraReady ? "Save snapshot" : "Open camera"}
          </strong>
          <small>Local preview first</small>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={saveLocation}
        >
          <span aria-hidden="true">⌖</span>
          <strong>Use location</strong>
          <small>Coarse history only</small>
        </button>
      </div>
      <label className="capture-description" htmlFor="capture-description">
        Optional local caption or description
        <input
          id="capture-description"
          maxLength={200}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Example: Lift L2 status at West Concourse"
        />
      </label>
      <video
        ref={videoRef}
        className={
          cameraReady ? "camera-preview" : "camera-preview hidden"
        }
        muted
        playsInline
        aria-label="Local camera preview"
      />
      <p className="capture-status" role="status">
        {status}
      </p>
      {selected && selectedUrl ? (
        <div className="media-preview">
          <div>
            <strong>{selected.label}</strong>
            <button
              className="text-button"
              type="button"
              onClick={() => setSelected(null)}
            >
              Close preview
            </button>
          </div>
          {selected.kind === "audio" ? (
            <audio
              controls
              src={selectedUrl}
              aria-label={selected.description || "Local audio capture"}
            />
          ) : selected.kind === "video" ? (
            <video
              controls
              src={selectedUrl}
              aria-label={selected.description || "Local video capture"}
            />
          ) : selected.kind === "photo" ? (
            // Blob URL is created locally from a user-owned capture.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={selectedUrl} alt="Locally saved camera capture" />
          ) : (
            <pre>
              {`Coarse location data stored as JSON (${formatBytes(selected.size)})`}
            </pre>
          )}
          <p>
            {selected.description ||
              "No transcript or caption was provided."}
          </p>
        </div>
      ) : null}
      <div className="vault-list">
        <div className="vault-list-head">
          <h3>Capture history</h3>
          {records.length ? (
            <button
              className="text-button text-danger"
              type="button"
              onClick={removeAll}
            >
              {confirmDeleteAll ? "Confirm delete all" : "Delete all"}
            </button>
          ) : null}
        </div>
        {records.length ? (
          records.map((record) => (
            <article key={record.id}>
              <span className="capture-kind">{record.kind.slice(0, 2)}</span>
              <div>
                <strong>{record.label}</strong>
                <span>{record.description || "No caption provided"}</span>
                <small>
                  {formatTime(record.createdAt)} · {formatBytes(record.size)}
                </small>
              </div>
              <button
                className="text-button"
                type="button"
                onClick={() => setSelected(record)}
              >
                Preview
              </button>
              <button
                className="text-button text-danger"
                type="button"
                onClick={() => remove(record.id)}
              >
                Delete
              </button>
            </article>
          ))
        ) : (
          <div className="empty-vault">
            <strong>No local captures yet</strong>
            <p>Permissions are requested only when you choose a capture action.</p>
          </div>
        )}
      </div>
    </AccessibleDialog>
  );
}
