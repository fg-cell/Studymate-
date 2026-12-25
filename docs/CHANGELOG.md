# Changelog

## 1.0.0

First working version of StudyMate on Expo SDK 58.

### Added

- Auth: email/password sign-up, sign-in, password reset, Google sign-in, sign-out.
- Home dashboard: greeting, stats, quick actions, upcoming items, recent files.
- Library: upload from device, search, filter, open, share, delete, cloud sync.
- Scanner: camera or photo picker to PDF, saved to library.
- Viewer: PDF in development build, Share fallback for other types and Expo Go.
- Planner: assignments and exams, local reminders, complete toggle, delete.
- Projects: list, create, edit, delete, templates, colors, deadlines.
- Notes: list, create, edit, delete, templates.
- Tools (Plus): AI summary, flashcards, quiz, PDF and slides export.
- Subscription: Stripe checkout on web, Superwall on mobile, local test paywall fallback.
- Profile and settings: profile edit, theme, notification prefs, dev paywall switch.
- Design system: light and dark themes, indigo primary, gold Plus, gradient and orbs, animated icons, press feedback, blurred tab bar.
- Convex backend: `generateStudySet`, `generateStudyMaterial`, `send`, `replyFor`, `setSubscription`, `/chat-history`.
- Firebase config kept for Auth: `firebase.json`, `firestore.rules`, `storage.rules` (legacy).
- Tests: 27 unit tests for templates, reminders, validation and format helpers.
- Docs: architecture, schema, setup, deployment, security, API, testing, troubleshooting, assessment.

### Notes

- Convex functions are deployed.
- No device or emulator run yet.
- Icons and splash images updated.
