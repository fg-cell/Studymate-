# Troubleshooting

## "Firebase is not configured"

`.env` is missing or incomplete. Copy `.env.example` to `.env`, set `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID` and `EXPO_PUBLIC_FIREBASE_APP_ID`, then restart with `npx expo start -c`.

## "Convex is not configured"

`.env` is missing `EXPO_PUBLIC_CONVEX_URL`. Set it to your Convex deployment URL, then restart with `npx expo start -c`.

## Google sign-in does nothing

- Add the client id for your platform to `.env` and restart: `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` on Android, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` on iOS, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` on web. The web id is used as a fallback on mobile.
- For Android, the OAuth client needs package `com.studymate.app` and the correct SHA-1.
- Enable Google in Firebase Auth and add the web client id.

## PDF does not open

- Expo Go cannot load `react-native-pdf`. Use a development build, or use Share.
- Web shows an info card; PDF viewing is in the mobile app.

## Camera scan does not work

Camera needs a development build or a device with camera permission. In Expo Go, use "Choose photos instead".

## No reminders

- Turn on notifications in Settings.
- Allow the system permission for StudyMate.
- Assignment reminders fire 1 day before the due date at 09:00. Exam reminders fire on the exam date at 09:00. Past times do not schedule.
- Android channel id: `studymate-reminders`.

## AI says Plus is required

Plus comes from the Convex subscription document. The local test switch does not unlock AI. Use the test paywall or set the document with `npx convex run subscriptions:setSubscription '{"uid":"...","active":true,"status":"active"}'`.

## AI fails with "not configured"

Set the Convex env vars and deploy again:

```bash
npx convex env set QIANFAN_API_KEY <key>
npx convex dev --once
```

## Cloud sync failed toast

The save stays on the device. Check that the user is signed in and that Convex is reachable.

## ESLint or TypeScript

Run them directly:

```bash
npx tsc --noEmit
npx eslint src
```

## Metro cache

```bash
npx expo start -c
```