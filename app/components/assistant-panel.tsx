"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  prepareOnDeviceAI,
  respondWithFallback,
  sanitizeOperationalContext,
} from "@/lib/assistant-provider";
import { getAssistantReply } from "@/lib/engine";
import { COPY, QUICK_PROMPTS } from "@/lib/mock-data";
import type {
  AssistantAvailability,
  AssistantReply,
  Language,
  OperationalState,
  Role,
} from "@/lib/types";

function ModePill({
  enabled,
  availability,
}: {
  enabled: boolean;
  availability: AssistantAvailability;
}) {
  const label = enabled
    ? availability === "downloading"
      ? "Downloading Gemini Nano"
      : "Gemini Nano on-device"
    : "Preset fallback";
  return <span className={`pill ${enabled ? "pill-good" : "pill-info"}`}>{label}</span>;
}

export function AssistantPanel({
  role,
  state,
  language,
  simpleLanguage,
  onAction,
  initialQuestion,
}: {
  role: Role;
  state: OperationalState;
  language: Language;
  simpleLanguage: boolean;
  onAction: (action: string) => void;
  initialQuestion?: string;
}) {
  const [input, setInput] = useState("");
  const [lastQuestion, setLastQuestion] = useState(
    initialQuestion ?? QUICK_PROMPTS[role][0],
  );
  const [onDeviceEnabled, setOnDeviceEnabled] = useState(false);
  const [availability, setAvailability] =
    useState<AssistantAvailability>("unavailable");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const deterministicReply = useMemo(
    () =>
      getAssistantReply(
        role,
        lastQuestion,
        state,
        language,
        simpleLanguage,
      ),
    [language, lastQuestion, role, simpleLanguage, state],
  );
  const [reply, setReply] = useState<AssistantReply>(deterministicReply);
  const [spoken, setSpoken] = useState(false);
  const activeReply = onDeviceEnabled ? reply : deterministicReply;

  useEffect(() => {
    if (!onDeviceEnabled) return;
    const controller = new AbortController();
    Promise.resolve().then(() => setBusy(true));
    respondWithFallback(
      {
        role,
        language,
        question: lastQuestion,
        context: sanitizeOperationalContext(state),
        simpleLanguage,
      },
      true,
      controller.signal,
    )
      .then((next) => setReply(next))
      .finally(() => setBusy(false));
    return () => controller.abort();
  }, [
    deterministicReply,
    language,
    lastQuestion,
    onDeviceEnabled,
    role,
    simpleLanguage,
    state,
  ]);

  function submit(value: string) {
    const question = value.trim().slice(0, 500);
    if (!question) return;
    setLastQuestion(question);
    setInput("");
  }

  async function enableAI() {
    setAvailability("downloading");
    const result = await prepareOnDeviceAI(setProgress);
    setAvailability(result);
    setOnDeviceEnabled(result === "available");
  }

  function speak() {
    if (!("speechSynthesis" in window)) {
      onAction("Speech synthesis is unavailable");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeReply.text);
    utterance.lang =
      language === "es" ? "es-ES" : language === "fr" ? "fr-FR" : "en-US";
    utterance.onend = () => setSpoken(false);
    setSpoken(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <section className="assistant card" aria-labelledby={`${role}-assistant`}>
      <div className="assistant-title">
        <div className="ai-orb" aria-hidden="true">
          OV
        </div>
        <div>
          <p className="eyebrow">Context-aware decision support</p>
          <h2 id={`${role}-assistant`}>OneVenue Assistant</h2>
        </div>
        <ModePill enabled={onDeviceEnabled} availability={availability} />
      </div>
      {!onDeviceEnabled ? (
        <div className="ai-enable-row">
          <p>
            Optional Gemini Nano via Chrome&apos;s Prompt API can answer free-text
            questions on-device. Preset guidance remains available everywhere.
          </p>
          <button
            className="button button-secondary"
            type="button"
            onClick={enableAI}
            disabled={availability === "downloading"}
          >
            {availability === "downloading"
              ? `Preparing${progress ? ` · ${progress}%` : "…"}`
              : "Enable Gemini Nano"}
          </button>
        </div>
      ) : null}
      <div className="assistant-body" aria-live="polite" aria-busy={busy}>
        <p className="assistant-situation">{activeReply.situation}</p>
        <p className="assistant-response">
          {busy ? "Reviewing stadium context…" : activeReply.text}
        </p>
        <div className="reply-evidence">
          <span>
            Confidence <strong>{activeReply.confidence}%</strong>
          </span>
          <span>
            Sources <strong>{activeReply.sourceIds.join(", ")}</strong>
          </span>
        </div>
        <p className="assistant-outcome">
          <strong>Expected outcome:</strong> {activeReply.expectedOutcome}
        </p>
        <div className="action-row">
          {activeReply.actions.map((action) => (
            <button
              className="text-button"
              type="button"
              key={action}
              onClick={() => onAction(action)}
            >
              {action}
            </button>
          ))}
          <button
            className="text-button"
            type="button"
            onClick={speak}
            aria-pressed={spoken}
          >
            {spoken ? "Speaking…" : "Read aloud"}
          </button>
        </div>
        <small className="assistant-limitations">{activeReply.limitations}</small>
      </div>
      <div className="quick-prompts" aria-label="Suggested questions">
        {QUICK_PROMPTS[role].map((prompt) => (
          <button type="button" key={prompt} onClick={() => submit(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
      <form
        className="assistant-form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          submit(input);
        }}
      >
        <label className="sr-only" htmlFor={`${role}-question`}>
          {COPY[language].ask}
        </label>
        <input
          id={`${role}-question`}
          value={input}
          maxLength={500}
          onChange={(event) => setInput(event.target.value)}
          placeholder={`${COPY[language].ask}…`}
        />
        <button className="button button-primary" type="submit">
          {COPY[language].send}
        </button>
      </form>
      <p className="privacy-note">
        Raw media and precise location never enter prompts. Generated suggestions
        cannot execute stadium actions without human approval.
      </p>
    </section>
  );
}
