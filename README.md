# OneVenue AI

> One stadium. One shared operational picture. One AI assistant for everyone.

OneVenue AI is a responsive, accessible stadium operations and fan-experience
prototype for the **Smart Stadiums & Tournament Operations** challenge
vertical. It connects fans, volunteers, accessibility coordinators, and
command-center operators through one simulated Unity Arena operating picture.

The submission is intentionally client-only: it demonstrates context-aware
decision logic with deterministic, preconfigured responses and scenarios. It
does not call an AI API, upload personal data, or require stadium hardware.

## Why this aligns with the challenge

A volunteer's lift report is not isolated in a chat window. It changes the
shared operational state:

1. Lift L2 becomes unavailable.
2. An accessibility incident is created and a trained volunteer is assigned.
3. The command center receives a procedure-cited recommendation.
4. Accessible routes stop using Lift L2 and move to Lift L3.
5. Affected fans receive an English, Spanish, or French route update.
6. The operator must approve any safety-relevant response.
7. Every step appears in the audit history.

The same pattern supports a train-arrival and Gate B crowd-surge scenario. This
connected workflow is the product's central differentiator.

## Product surfaces

- **Fan experience:** profile-aware assistance, service discovery, alerts,
  kickoff itinerary, text directions, and accessible route changes.
- **Staff copilot:** text incident reporting, local voice-note capture,
  deterministic incident classification, staff assignment, and procedure
  citations.
- **Accessibility desk:** step-free routing, lift and facility status,
  assistance coordination, quiet-route alternatives, and trained-staff counts.
- **Command center:** occupancy and queue indicators, incident management,
  scenario controls, AI-style recommendations, approval gates, multilingual
  alerts, and audit history.
- **Guided demo:** an eight-scene, 5–7 minute story that moves across all four
  roles while preserving the same shared state.

## Decision approach

The deterministic engine in `lib/engine.ts` combines three inputs:

- the active role and language;
- a known user prompt or incident report;
- the current stadium state, including lift availability, crowd load, alerts,
  incidents, tasks, and approved recommendations.

It returns a preset response with a confidence indicator, source citation, and
safe follow-up actions. When the same accessible-route prompt is asked before
and after the Lift L2 failure, the answer changes because the shared state has
changed. Unknown prompts fall back to a bounded capability explanation instead
of inventing an operational rule.

This response boundary can later be replaced by a real structured-output GenAI
provider without changing the UI or stadium reducer. A production integration
should preserve the same procedure citations, schema validation, human
approval, and audit controls.

## Privacy and security

- No backend, AI API, analytics, WebSocket, or upload endpoint.
- No facial recognition, biometric processing, or camera analytics.
- Media capture starts only after an explicit browser-permission action.
- Audio clips are capped at 30 seconds; video clips are capped at 15 seconds.
- Raw media and history are stored only in IndexedDB on that device.
- The local media vault is capped at 100 MB with item-level and clear-all
  deletion.
- Exact location is not persisted. Only a three-decimal coarse position,
  accuracy, and fictional stadium landmark are saved.
- Browser speech synthesis may read preset responses aloud; speech recognition
  is deliberately excluded because some browser implementations may send audio
  to a vendor service.
- Critical recommendations never execute automatically and always require a
  human approval action.
- Simulated-data and non-live-venue labels remain visible throughout the app.

See [SECURITY.md](SECURITY.md) for the complete trust boundary.

## Accessibility

The interface includes:

- keyboard-operable controls and a skip link;
- visible focus states and semantic headings, forms, tables, and dialogs;
- high-contrast, large-text, reduced-motion, and simple-language modes;
- English, Spanish, and French assistant responses and fan alerts;
- text alternatives and step-by-step instructions for the stadium map;
- color-independent labels and symbols for status;
- browser text-to-speech for assistant replies;
- explicit, caption-ready media controls;
- responsive layouts for control-room displays, tablets, phones, and kiosks.

## Technical architecture

- Vinext/Next-compatible React 19 application
- TypeScript with strict type checking
- CSS design system with no runtime UI library
- Pure reducer for connected operational state
- Pure deterministic assistant and incident-classification functions
- Native IndexedDB wrapper for device-local persistence
- Native MediaRecorder, getUserMedia, Geolocation, and SpeechSynthesis APIs
- Vitest, Testing Library, fake-indexeddb, and axe-core

No database binding or object-storage binding is configured. `.openai/hosting.json`
keeps both optional bindings `null`.

## Run locally

Prerequisites:

- Node.js 22.13 or newer
- npm

```bash
npm ci
npm run dev
```

Open the local URL printed by the development server.

## Validate

```bash
npm run build
npm run lint
npm test
```

The test suite covers:

- lift-failure propagation across incidents, routing, staffing, alerts, and
  recommendations;
- idempotent scenario handling;
- human approval before crowd alerts are published;
- multilingual and state-aware assistant responses;
- incident classification and procedure citations;
- IndexedDB media and operational-state persistence;
- role selection, guided-demo startup, accessibility controls, and an
  axe-core landing-page audit.

## Guided demo script

1. Start as Sofia and ask for vegetarian food before Section 118.
2. Switch to James and show the step-free route to Section 210.
3. Trigger the Lift L2 failure.
4. File the volunteer report and review the structured incident.
5. Return to James to see the Lift L3 reroute.
6. Trigger the train arrival and Gate B surge.
7. Approve the command-center response.
8. Ask what the next shift should know.

## Assumptions and limitations

- Unity Arena, users, procedures, crowd values, tickets, weather, transport,
  sensors, staff locations, and incidents are fictional demo data.
- “AI” responses are deterministic placeholders, not output from a generative
  model. This is disclosed here and in the in-product privacy text.
- Browser permission and codec support varies. Unsupported or denied media
  capabilities fail with a clear local message.
- The stadium schematic is not a real indoor-positioning system.
- The prototype does not execute emergency actions or replace trained venue
  personnel.

## Repository rules

- Public repository
- Single `main` branch
- Generated dependencies and build output are ignored
- MIT licensed
- Final tracked repository size is verified below the 10 MB challenge limit
