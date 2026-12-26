# الأحمد | Al Ahmad

Offline-first mobile app source for **الأحمد**, with Arabic RTL and English support, large accessible controls, role-based flows, Android/iOS Capacitor projects, and production-readiness scaffolding.

## Stack Choice

Flutter is not installed in this environment, and the uploaded requirements file path `/mnt/data/Al_Ahmad_App_Master_Requirements_AR.md` was not available in this session. To deliver quickly, this project is implemented as a mobile-first Capacitor app that runs on Android and iOS, with the web app as the shared UI layer.

## Run Locally

Run the API and app in separate terminals:

```bash
npm run api
npm run start
```

Open:

```text
http://localhost:4173
```

The local API creates an initial admin from `AL_AHMAD_ADMIN_USERNAME` and `AL_AHMAD_ADMIN_PASSWORD`. The admin must change the temporary password on first sign-in.

## Authentication

- Only admins create accounts and assign roles; the sign-in screen never accepts a role from the user.
- Passwords are salted and hashed with PBKDF2-SHA256.
- Sessions are signed and expire after seven days.
- Repeated failed sign-ins temporarily lock the account.
- Protected API routes reload the current account role and active state for every request.
- Admins can create, rename, reassign, reset, suspend, reactivate, and delete accounts, with an optional secure random-password generator in the UI.

## Implemented Current Scope

- Arabic RTL and English language toggle.
- Role-based flows:
  - Pilgrim
  - Contractor
  - Male guide
  - Female guide
  - Platform admin
- Managed username/password authentication with forced first-sign-in password change.
- Admin account-management dashboard.
- Group joining with server validation.
- Pilgrim profile editing synchronized with the server.
- Senior mode with larger controls.
- Lost and Medical Emergency flows.
- Alert status tracking from received to resolved.
- Active alerts dashboard for staff roles.
- Live foreground GPS capture for alerts, with explicit consent and iOS permission text.
- Hotel and gathering-point directions in Apple Maps.
- Announcements with local read tracking.
- Daily schedules.
- Rituals, prayers, health, and safety content.
- Location-sharing consent toggle.
- Group management and pilgrim management.
- Real network detection and a persistent offline action queue.
- SMS/call fallback buttons using device URL schemes.
- Privacy screen.
- In-app server account deletion followed by local data deletion.
- Branded iOS app icon and launch screen.
- Installable PWA manifest and service worker cache.

## Remaining Release Integrations

These require external accounts or final organization details before public store release:

- Push notifications.
- Final hosted privacy policy and legal owner details.
- App Store / Play Store signing and submission accounts.

## Production Release

Arabic production checklist: [PRODUCTION_RELEASE_AR.md](./PRODUCTION_RELEASE_AR.md)

Privacy policy draft: [privacy-policy.html](./privacy-policy.html)

Production environment template: [.env.production.example](./.env.production.example)

Sponsor demo guide: [DEMO_GUIDE_AR.md](./DEMO_GUIDE_AR.md)

Multi-device demo guide: [MULTI_DEVICE_DEMO_AR.md](./MULTI_DEVICE_DEMO_AR.md)

## iPhone

The project includes `capacitor.config.json` so the PWA can be wrapped with Capacitor for Android and iPhone testing. Arabic mobile build steps are available in [MOBILE_BUILD_AR.md](./MOBILE_BUILD_AR.md).

```bash
npm run ios:device-sync
npm run ios
```

The Xcode workspace is `ios/App/App.xcworkspace`. Select an Apple Development Team, choose an iPhone or simulator, and press Run. `npm run ios:build` performs an unsigned command-line build when the installed iOS platform is available.

Before installing on a physical iPhone, run `npm run ios:preflight`. It verifies the signing identity, trusted device connection, and SMS credentials without printing any secret values.

## Architecture Summary

See [ARCHITECTURE.md](./ARCHITECTURE.md).

## Requirements Coverage

See [REQUIREMENTS_COVERAGE.md](./REQUIREMENTS_COVERAGE.md).

## Screenshots

- [Pilgrim home](./screenshots/home.png)
- [Staff alerts dashboard](./screenshots/alerts-dashboard.png)
