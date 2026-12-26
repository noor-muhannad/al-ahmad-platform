# Architecture Summary

## Runtime

The MVP is a dependency-free mobile PWA:

- `index.html` loads the app shell.
- `src/styles.css` contains the high-contrast responsive mobile UI.
- `src/app.js` contains mock domain data, local state, rendering, and event handling.
- `service-worker.js` caches the app shell for offline use.
- `manifest.webmanifest` enables home-screen installation on supported mobile browsers.

## Offline-First Model

The app treats local state as the source of truth for the MVP:

- Profile data, selected role, language, senior mode, alerts, read announcements, group state, and location consent are stored in `localStorage`.
- The service worker caches source assets so the app can reopen offline after the first load.
- The offline toggle simulates poor connectivity and increments a local sync queue when actions would require the backend.
- Alert creation still works while offline and starts at the local "received" status.

In production, the local state layer should become a repository boundary backed by:

- Secure encrypted device storage for sensitive data.
- A local database such as SQLite.
- A background sync queue.
- Conflict resolution rules for guide/contractor updates.
- Backend APIs for authentication, groups, alerts, schedules, announcements, and location.

## Roles

The MVP supports four roles:

- Pilgrim: emergency actions, group joining, profile, journey placeholders, content library, privacy controls.
- Contractor: active alerts dashboard, group management, pilgrim management, announcements, schedules.
- Male guide: same staff operations with guide context.
- Female guide: same staff operations with guide context.

The current MVP uses client-side role switching for preview. Production must enforce roles server-side.

## Data Safety

Privacy and consent screens are implemented as first-class flows:

- Location sharing is opt-in.
- The UI explains that location sharing is for trip support and alerts.
- End-trip deletion clears local trip data.

Production must add real legal copy, audit logging, deletion API calls, and a retention policy.
