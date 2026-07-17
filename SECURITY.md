# Security and privacy

OneVenue AI is a client-only demonstration. It has no application backend, no
AI provider integration, no analytics, and no upload endpoint.

## Data handling

- Camera, microphone, video, and geolocation permissions are requested only
  after a user selects the matching action.
- Audio, video, snapshots, and coarse location records are stored only in the
  browser's IndexedDB database.
- Exact geolocation is kept in memory only long enough to create a
  three-decimal coarse record and a fictional Unity Arena landmark.
- The local media vault is capped at 100 MB. Users can delete individual items
  or clear the complete vault.
- Operational demo history is also device-local and can be reset from the
  footer.
- No biometric identification, facial recognition, camera analysis, or
  background capture is implemented.

Browser and operating-system permission behavior remains controlled by the
user's browser. Clearing site data also removes OneVenue's local data.

## Safety boundaries

- Every operational status is visibly identified as simulated.
- Safety-relevant recommendations require explicit human approval.
- Recommendations show confidence and an approved fictional procedure source.
- OneVenue does not contact emergency services or control gates, lifts,
  signage, public-address systems, or access-control equipment.
- The interface states that it is not connected to a live venue.

## Reporting a problem

Please open a GitHub issue without attaching personal recordings, precise
location information, credentials, or other sensitive data.
