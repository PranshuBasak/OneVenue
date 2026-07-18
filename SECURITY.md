# Security and privacy

OneVenue AI is a client-only demonstration. It has no application backend,
cloud AI API, analytics, or upload endpoint. Supported Chrome installations may
optionally use the browser-managed on-device Prompt API; deterministic guidance
remains the default and fallback.

## Data handling

- Camera, microphone, video, and geolocation permissions are requested only
  after a user selects the matching action.
- Audio, video, snapshots, and coarse location records are stored only in the
  browser's IndexedDB database.
- Exact geolocation is kept in memory only long enough to create a
  three-decimal coarse record and a fictional Unity Arena landmark.
- The local media vault is capped at 100 MB. Users can delete individual items
  or clear the complete vault after confirmation. Each capture is capped at
  10 MB and recordings use constrained bitrates.
- Raw media and precise location never enter assistant prompts.
- Operational demo history is also device-local and can be reset from the
  footer.
- No biometric identification, facial recognition, camera analysis, or
  background capture is implemented.

Browser and operating-system permission behavior remains controlled by the
user's browser. Clearing site data also removes OneVenue's local data.

## Safety boundaries

- Every operational status is visibly identified as simulated.
- Model output is schema-validated against approved sources and action names.
- Safety-critical requests bypass generated output.
- Safety-relevant recommendations require explicit human approval.
- Recommendations show confidence and an approved fictional procedure source.
- OneVenue does not contact emergency services or control gates, lifts,
  signage, public-address systems, or access-control equipment.
- The interface states that it is not connected to a live venue.
- Production responses set a restrictive Content Security Policy, frame
  denial, content-type protection, referrer controls, cross-origin boundaries,
  and a Permissions Policy limited to same-origin camera, microphone, and
  geolocation use.

## Reporting a problem

Please open a GitHub issue without attaching personal recordings, precise
location information, credentials, or other sensitive data.
