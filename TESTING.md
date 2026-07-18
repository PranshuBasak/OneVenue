# Testing strategy

OneVenue tests the complete client application, not only isolated utility
modules. The enforced coverage scope is `app/**/*.{ts,tsx}` plus `lib/**/*.ts`.
Only Next.js entry files (`app/layout.tsx`, `app/page.tsx`) and the type-only
declaration module (`lib/types.ts`) are excluded.

## Current verified baseline

| Measure | Result | Enforced minimum |
| --- | ---: | ---: |
| Test files | 12 passing | All |
| Tests | 69 passing | All |
| Statements | 93.33% | 90% |
| Branches | 84.73% | 80% |
| Functions | 94.11% | 90% |
| Lines | 95.85% | 90% |

Run the same gate used for final validation:

```bash
npm ci
npm run validate
```

`npm run validate` executes strict TypeScript checking, ESLint, the app-wide
coverage suite, and a production Next.js build.

## What is exercised

- Connected lift-failure and crowd-surge workflows across fan, staff,
  accessibility, and command workspaces.
- All eight guided-demo scenes against one shared reducer state.
- Human approval, recommendation editing, task transitions, route publishing,
  volunteer contact, alerts, audit history, and operational reset.
- Gemini Nano Prompt API states: available, downloadable, unavailable,
  preparation, structured output, malformed output, safety bypass, abort, and
  deterministic fallback.
- English, Spanish, and French context-aware replies and profile-aware routes.
- Camera, microphone, video recording, coarse geolocation, IndexedDB
  persistence, quota/permission failures, capture conflicts, and media cleanup.
- Keyboard focus entry/wrapping/restoration, Escape and click-outside dialog
  closing, accessibility preferences, speech synthesis, clipboard failures,
  semantic tables, and axe-core checks across every role.
- Repository architecture, platform configuration, security headers, and
  documented challenge-capability gates.

Browser and device APIs are mocked at their public boundaries. Tests assert
cleanup of tracks, recorders, timers, object URLs, and aborted model sessions;
no test requires real personal media or sends data over the network.

## Manual release checks

Before the final challenge attempt:

1. Exercise every visible control with keyboard and pointer input.
2. Verify camera, microphone, and location with both allow and deny outcomes.
3. Check 320, 390, 768, 1280, and 1440 pixel widths for horizontal overflow.
4. Confirm the browser console has no errors and axe has no serious violations.
5. Inspect the production build, security headers, single branch, public
   repository visibility, and tracked repository size.
