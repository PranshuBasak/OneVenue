# OneVenue AI

> One stadium. One shared operational picture. One AI assistant for everyone.

OneVenue AI is a responsive, accessible stadium operations and fan-experience
prototype for the **Smart Stadiums & Tournament Operations** challenge
vertical. It connects fans, volunteers, accessibility coordinators, and
command-center operators through one simulated Unity Arena operating picture.

The submission is intentionally client-only. It combines optional **Gemini Nano
through Chrome's built-in Prompt API** with deterministic, preconfigured
responses and scenarios. It does not call a cloud AI API, upload personal data,
or require stadium hardware.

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

## Problem statement coverage

| World Cup 2026 objective | OneVenue evidence |
| --- | --- |
| GenAI-enabled assistance | Optional Gemini Nano through Chrome's Prompt API produces validated, source-bound JSON; deterministic guidance remains available everywhere |
| Navigation | Fan profiles combine seat, location, mobility needs, venue queues, and live route availability |
| Crowd management and transportation | A simulated train arrival raises Gate B demand and produces a procedure-grounded redistribution plan |
| Accessibility | Lift L2 failure removes an unsafe step-free route, selects Lift L3, and coordinates trained help |
| Multilingual assistance | The shared assistant and operational alerts support English, Spanish, and French |
| Operational intelligence | Incidents, tasks, confidence, approved sources, expected outcomes, and shift handovers share one state |
| Real-time decision support | Recommendations update as scenarios change, while allowlisted actions and human approvals remain deterministic |
| Sustainability | Bypassing cloud APIs via on-device Gemini Nano execution reduces server energy overhead, saves device battery, and eliminates dedicated physical stadium hardware |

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

The assistant provider combines three inputs:

- the active role and language;
- a known user prompt or incident report;
- the current stadium state, including lift availability, crowd load, alerts,
  incidents, tasks, and approved recommendations.

When Chrome's built-in Prompt API is available, a user may explicitly enable
Gemini Nano for on-device free-text assistance. Responses use a strict JSON
schema, an approved source/action allowlist, bounded input, a 20-second timeout,
and deterministic fallback. No model output directly changes operational
state. See Chrome's official [Prompt API
documentation](https://developer.chrome.com/docs/ai/prompt-api).

The fallback returns a preset response with a confidence indicator, source
citation, and safe follow-up actions. When the same accessible-route prompt is
asked before and after the Lift L2 failure, the answer changes because the
shared state has changed. Unknown prompts fall back to a bounded capability
explanation instead of inventing an operational rule.

Critical or emergency language always bypasses generated output. Incident
classification remains deterministic in this safety-focused prototype.

## Privacy and security

- No backend, AI API, analytics, WebSocket, or upload endpoint.
- Optional on-device GenAI is progressive enhancement and never receives raw
  media, precise coordinates, or unnecessary personal information.
- No facial recognition, biometric processing, or camera analytics.
- Media capture starts only after an explicit browser-permission action.
- Audio clips are capped at 30 seconds; video clips are capped at 15 seconds.
- Raw media and history are stored only in IndexedDB on that device.
- The local media vault is capped at 100 MB and 10 MB per capture, with
  item-level deletion and confirmed clear-all deletion.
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

## Sustainability

- **On-device execution:** Running the optional Gemini Nano model locally in the browser eliminates continuous cloud API queries and reduces the associated data-center energy consumption and network transmission footprint.
- **Resource conservation:** Client-side processing allows the app to operate offline or under congested network conditions, preserving local device batteries and network bandwidth in crowded stadium zones.
- **Infrastructure efficiency:** Since the system uses existing user devices without requiring backend servers, database storage, or dedicated stadium hardware, it reduces operational overhead and electronic waste.

## Technical architecture

- Native Next.js 16 App Router application
- TypeScript with strict type checking
- CSS design system with no runtime UI library
- Pure reducer for connected operational state
- Pure deterministic assistant and incident-classification functions
- Typed Gemini Nano Prompt API provider with structured-output validation and
  fallback
- Native IndexedDB wrapper for device-local persistence
- Native MediaRecorder, getUserMedia, Geolocation, and SpeechSynthesis APIs
- Vitest, Testing Library, fake-indexeddb, and axe-core

No database, object storage, server-side API, or external runtime binding is
configured.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for module ownership, the
decision flow, and the GenAI safety boundary. See [TESTING.md](TESTING.md) for
the app-wide coverage scope and [docs/EVALUATION.md](docs/EVALUATION.md) for a
direct challenge-evidence map.

## Run locally

Prerequisites:

- Node.js 22.13 or newer
- npm

```bash
npm ci
npm run dev
```

Open the local URL printed by the development server.

## Deploy to Vercel

The repository uses native Next.js scripts and requires no custom Vercel build
configuration.

1. Import the repository into Vercel.
2. Select the **Next.js** framework preset.
3. Leave the root directory at the repository root.
4. Leave the build command and output directory at their defaults.
5. Deploy.

Vercel will run `npm run build`, which executes `next build`. Do not select the
Vite preset and do not configure `dist` as the output directory.

## Validate

```bash
npm run build
npm run lint
npm run typecheck
npm run test:coverage
```

The 69-test suite covers:

- lift-failure propagation across incidents, routing, staffing, alerts, and
  recommendations;
- idempotent scenario handling;
- human approval before crowd alerts are published;
- multilingual and state-aware assistant responses;
- incident classification and procedure citations;
- IndexedDB media and operational-state persistence;
- role selection, guided-demo startup, accessibility controls, and an
  axe-core landing-page audit.
- on-device AI availability, preparation, structured output, invalid-output
  fallback, and safety-critical bypass;
- dialog focus trapping, Escape handling, focus restoration, denied recording
  permission, functional alerts, recommendation editing, and profile routes;
- camera, microphone, video recording, coarse geolocation, storage, clipboard,
  cleanup, and permission-denied paths;
- all visible role workspaces, command approval/editing, staff tasks, local
  reset, dialog focus wrapping, speech, and assistant actions;
- **app-wide coverage of 93.33% statements, 84.73% branches, 94.11% functions,
  and 95.85% lines**, enforced at 90/80/90/90 respectively. Only framework
  entry files and type-only declarations are excluded.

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
- Gemini Nano through Chrome's Prompt API depends on compatible Chrome browser
  and hardware support.
  Unsupported, downloading, or failed model states use the deterministic
  fallback without blocking the demo.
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
