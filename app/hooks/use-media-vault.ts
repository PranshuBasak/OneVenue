"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createCaptureId, nowIso } from "@/lib/format";
import {
  MAX_CAPTURE_ITEM_BYTES,
  clearCaptures,
  deleteCapture,
  getCaptureSummary,
  saveCapture,
} from "@/lib/storage";
import type { CaptureKind, CaptureRecord } from "@/lib/types";

export function useMediaVault(onClose: () => void) {
  const [records, setRecords] = useState<CaptureRecord[]>([]);
  const [usage, setUsage] = useState(0);
  const [status, setStatus] = useState("Nothing is recording.");
  const [recordingKind, setRecordingKind] = useState<CaptureKind | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [selected, setSelected] = useState<CaptureRecord | null>(null);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const mountedRef = useRef(true);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function stopStream() {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    if (mountedRef.current) setCameraReady(false);
  }

  async function refresh() {
    const summary = await getCaptureSummary();
    if (!mountedRef.current) return;
    setRecords(summary.records);
    setUsage(summary.usage);
  }

  useEffect(() => {
    mountedRef.current = true;
    getCaptureSummary()
      .then((summary) => {
        if (!mountedRef.current) return;
        setRecords(summary.records);
        setUsage(summary.usage);
      })
      .catch(() => {
        if (mountedRef.current) setStatus("Local storage is unavailable.");
      });

    return () => {
      mountedRef.current = false;
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.ondataavailable = null;
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
      stopStream();
    };
  }, []);

  async function persistBlob(
    blob: Blob,
    kind: CaptureKind,
    label: string,
  ) {
    const record: CaptureRecord = {
      id: createCaptureId(kind),
      kind,
      label,
      mimeType: blob.type || "application/octet-stream",
      size: blob.size,
      createdAt: nowIso(),
      description: description.trim().slice(0, 200) || undefined,
      blob,
    };
    if (!record.size) throw new Error("No media data was captured.");
    if (record.size > MAX_CAPTURE_ITEM_BYTES) {
      throw new Error("This capture exceeds the 10 MB per-item limit.");
    }
    await saveCapture(record);
    await refresh();
    if (!mountedRef.current) return;
    setDescription("");
    setStatus(`${label} saved only in this browser.`);
  }

  async function startRecording(kind: "audio" | "video") {
    try {
      if (busy || recordingKind || cameraReady) {
        setStatus("Finish the current capture before starting another.");
        return;
      }
      setBusy(true);
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error("Media recording is not supported in this browser.");
      }
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: kind === "video" ? { facingMode: "environment" } : false,
      });
      streamRef.current = stream;
      if (kind === "video" && videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, {
        audioBitsPerSecond: 64_000,
        videoBitsPerSecond: kind === "video" ? 600_000 : undefined,
      });
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        try {
          await persistBlob(
            blob,
            kind,
            kind === "audio" ? "Voice note" : "Local camera clip",
          );
        } catch (error) {
          setStatus(error instanceof Error ? error.message : "Capture failed.");
        } finally {
          stopStream();
          if (mountedRef.current) {
            setRecordingKind(null);
            setBusy(false);
          }
        }
      };
      recorder.start();
      setRecordingKind(kind);
      const seconds = kind === "audio" ? 30 : 15;
      setStatus(
        `${kind === "audio" ? "Audio" : "Video"} is recording locally. It will stop after ${seconds} seconds.`,
      );
      stopTimerRef.current = setTimeout(() => recorder.stop(), seconds * 1000);
    } catch (error) {
      stopStream();
      setRecordingKind(null);
      setBusy(false);
      setStatus(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Camera or microphone permission was denied. You can continue without recording."
          : error instanceof Error
            ? error.message
            : "Permission was not granted.",
      );
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
      setStatus("Finishing the local capture…");
    }
  }

  async function startCamera() {
    try {
      if (busy || recordingKind) {
        setStatus("Finish the current capture before opening the camera.");
        return;
      }
      setBusy(true);
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
      setStatus("Camera preview is local and is not being recorded.");
    } catch (error) {
      setBusy(false);
      setStatus(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Camera permission was denied. You can continue without a photo."
          : error instanceof Error
            ? error.message
            : "Camera permission was denied.",
      );
    }
  }

  async function saveSnapshot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    context?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    if (blob) {
      try {
        await persistBlob(blob, "photo", "Local camera snapshot");
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Snapshot failed.");
      }
    }
    stopStream();
    setBusy(false);
  }

  function saveLocation() {
    if (!navigator.geolocation) {
      setStatus("Geolocation is unavailable in this browser.");
      return;
    }
    if (busy || recordingKind || cameraReady) {
      setStatus("Finish the current capture before saving location.");
      return;
    }
    setBusy(true);
    setStatus("Waiting for location permission…");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coarse = {
          latitude: Number(position.coords.latitude.toFixed(3)),
          longitude: Number(position.coords.longitude.toFixed(3)),
          accuracyMeters: Math.round(position.coords.accuracy),
          selectedLandmark: "Unity Arena · Gate C (demo mapping)",
          capturedAt: nowIso(),
          note: "Exact coordinates were used only in memory and were not retained.",
        };
        const blob = new Blob([JSON.stringify(coarse, null, 2)], {
          type: "application/json",
        });
        try {
          await persistBlob(blob, "location", "Coarse location snapshot");
        } catch (error) {
          setStatus(error instanceof Error ? error.message : "Location failed.");
        } finally {
          setBusy(false);
        }
      },
      (error) => {
        setBusy(false);
        setStatus(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. You can continue without it."
            : "Location could not be read. Try again near the stadium entrance.",
        );
      },
      { enableHighAccuracy: false, maximumAge: 0, timeout: 10000 },
    );
  }

  async function remove(id: string) {
    await deleteCapture(id);
    if (selected?.id === id) setSelected(null);
    await refresh();
    setStatus("Capture deleted from this browser.");
  }

  async function removeAll() {
    if (!confirmDeleteAll) {
      setConfirmDeleteAll(true);
      setStatus("Press Delete all again to confirm permanent local deletion.");
      return;
    }
    await clearCaptures();
    setSelected(null);
    await refresh();
    setStatus("All local media has been deleted.");
    setConfirmDeleteAll(false);
  }

  function closeVault() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.ondataavailable = null;
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    stopStream();
    onClose();
  }

  const selectedUrl = useMemo(
    () => (selected ? URL.createObjectURL(selected.blob) : null),
    [selected],
  );

  useEffect(
    () => () => {
      if (selectedUrl) URL.revokeObjectURL(selectedUrl);
    },
    [selectedUrl],
  );

  return {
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
  };
}
