# Troubleshooting

## "Firebase is not configured"

`.env` is missing or incomplete. Copy `.env.example` to `.env`, set `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID` and `EXPO_PUBLIC_FIREBASE_APP_ID`, then restart with `npx expo start -c`.

## Google sign-in does nothing

- Add at least one `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID` to `.env` and restart.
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

Plus comes from the Firestore document `users/{uid}/subscription/current` with `active: true`. The local test switch does not unlock AI. Use Stripe checkout or set the document with the Admin SDK for tests.

## AI fails with "not configured"

Set the function secrets and parameters, then deploy again:

```bash
firebase functions:secrets:set QIANFAN_API_KEY
```

## Cloud sync failed toast

The save stays on the device. Check that Firebase rules are deployed and that the user is signed in.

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
