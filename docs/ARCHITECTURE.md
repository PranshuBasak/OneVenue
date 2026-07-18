# OneVenue architecture

OneVenue is a client-only Next.js application. The architecture keeps venue
state, GenAI, browser capabilities, and presentation in separate boundaries so
that simulated operational decisions remain explainable and testable.

## Module ownership

| Area | Responsibility |
| --- | --- |
| `app/one-venue-app.tsx` | Application shell, role navigation, demo orchestration, and trusted status announcements |
| `app/surfaces/` | Independent fan, staff, accessibility, command-center, and landing workspaces |
| `app/components/` | Reusable assistant, dialog, map, media-vault, and UI primitives |
| `app/hooks/` | Operational-state persistence and browser media lifecycle |
| `lib/engine.ts` | Pure stadium reducer, deterministic assistant, and incident classification |
| `lib/assistant-provider.ts` | Gemini Nano browser Prompt API boundary, sanitization, validation, timeout, abort, and fallback |
| `lib/operational-actions.ts` | Fixed assistant-action registry; unknown model actions are rejected |
| `lib/storage.ts` | Versioned IndexedDB persistence with item and total storage limits |
| `tests/` | Decision, provider, persistence, workflow, dialog, media-failure, and axe tests |

## Decision flow

1. A fan, volunteer, accessibility coordinator, or operator asks a question or
   changes the simulated scenario.
2. Only bounded operational context enters the assistant request. Raw media,
   exact coordinates, names, and free-form incident descriptions are excluded.
3. If the user explicitly enables supported Gemini Nano, the browser model
   returns constrained JSON.
4. Runtime validation rejects unknown sources, actions, invalid confidence,
   oversized fields, and malformed output.
5. Safety-critical requests and all model failures use deterministic,
   procedure-grounded guidance.
6. Assistant actions pass through a fixed registry. Only approved state
   operations can reach the reducer.
7. Recommendations never execute safety-relevant changes automatically; the
   command operator approves them.
8. The reducer updates shared state and audit history so every role sees the
   same result.

## Trust boundary

- No backend, analytics, cloud AI API, media upload, or external data store.
- Camera, microphone, and geolocation are requested only after a user action.
- Media is bounded, stored in IndexedDB, previewed through revocable object
  URLs, and deleted by the user.
- Browser-model sessions use a 20-second timeout, accept cancellation, and are
  destroyed after each response.
- Production security headers restrict framing, content sources, referrers,
  browser permissions, and cross-origin behavior.

## Sustainability design

- **On-device execution:** Eliminates standard cloud computing backend resources, minimizing energy consumption.
- **Client-only boundary:** Restricting operational logic to local code execution avoids constant network utilization, preserving mobile device battery life under high-density stadium conditions.
- **Hardware-free rollout:** Uses existing client-side browser runtimes, eliminating any requirement to manufacture, ship, or install dedicated stadium operations servers.

## Verification

`npm run validate` runs strict TypeScript, Next.js ESLint, coverage-enforced
Vitest tests, and the production Next.js build. Workflow tests execute all eight
guided scenes and axe-check the landing page plus every role workspace.
