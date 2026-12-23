# StudyMate

StudyMate is a study app built with Expo SDK 58, React Native and TypeScript.
It captures course material, stores it in a library, plans assignments and exams, and uses AI to make study sets.

## Features

- Email/password and Google sign-in with Firebase Auth.
- Library: upload files, scan documents to PDF, view PDFs in a development build, share files.
- Planner: assignments and exams, local reminders, completion tracking.
- Projects and notes with starter templates.
- Tools (Plus): AI summary, flashcards and quiz from your notes. Export to PDF or slides.
- Subscription: Stripe checkout on web, Superwall paywall on mobile. Plus is verified on the server.
- Profile and settings: theme, notification preferences, profile edit.
- Design system: indigo primary, light and dark themes, gold for Plus, moving background orbs, animated icons, press feedback.

Most data is saved on the device first, then synced to Firestore and Storage when Firebase is configured.

## Quick start

```bash
npm install
cp .env.example .env   # add your keys
npx expo start
```

Without Firebase keys, the app starts in a local-only mode and shows "Firebase is not configured".
In non-production builds you can open the template preview at `/demo`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run start` | Start the Expo dev server |
| `npm run android` | Start on Android |
| `npm run ios` | Start on iOS |
| `npm run web` | Start on web |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint on `src` |
| `npm run test` | Jest tests in `tests` |

## Expo Go limits

Expo Go cannot run `react-native-pdf`, Superwall or the native scanner module.
The app detects Expo Go and shows clear cards with a Share option instead.
For full features, use a development build.

## Project layout

```
src/app/          Expo Router routes
src/components/   UI primitives and the tab bar
src/features/     Project and note forms
src/services/     Auth, library, AI, payments, notifications, storage
src/data/         Templates and catalog data
src/utils/        Format, reminders, ids
src/validation/   Form checks
src/theme/        Colors, spacing, theme provider
functions/        Firebase Cloud Functions (TypeScript)
tests/            Jest unit tests
docs/             Project docs
```

## Cloud setup

Firebase rules, Storage rules and Cloud Functions are in this repo, but they are not deployed.
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the steps and the required secrets.

## Docs

- [Architecture](docs/ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [Environment setup](docs/ENVIRONMENT_SETUP.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Security](docs/SECURITY.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [Testing](docs/TESTING.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Technical assessment](docs/ASSESSMENT.md)
- [Changelog](docs/CHANGELOG.md)

## Known gaps

- App icons, splash image and adaptive icon are still Expo template placeholders.
- Cloud sync pulls nothing back on a new device. Local data is the source of truth in this version.
- `functions/` dependencies are not installed in this workspace, so the Cloud Functions were not built here.
- No device or emulator run was done in this workspace.
