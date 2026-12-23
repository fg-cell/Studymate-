# Architecture

## Layers

```
src/app/          Screens (Expo Router file routes)
src/components/   UI primitives, tab bar, background, icons
src/features/     Forms for projects and notes
src/services/     Logic: auth, library, AI, payments, notifications
src/data/         Templates, project colors
src/utils/        Pure helpers
src/validation/   Pure form validation
src/theme/        Design tokens and theme provider
```

Screens call services. Pure helpers hold logic that tests can check without React Native.

## Root flow

`src/app/_layout.tsx` wraps the app with:

- `SafeAreaProvider`, `GestureHandlerRootView`, `ThemeProvider`
- `ToastProvider`
- `AuthProvider`
- `SubscriptionProvider`

It hides the splash screen when ready, follows notification taps, and redirects signed-out users to `/sign-in`.
`AppBackground` draws the gradient and three slow orbs behind transparent screens.

## Routes

| Route | Purpose |
| --- | --- |
| `/sign-in`, `/sign-up` | Auth screens in the `(auth)` group |
| `/(tabs)/index` | Home dashboard |
| `/(tabs)/library` | File library with search, filter and actions |
| `/(tabs)/planner` | Assignments and exams with reminders |
| `/(tabs)/tools` | AI study tools (Plus) |
| `/(tabs)/profile` | Profile summary and links |
| `/scan` | Camera or photo scan to PDF |
| `/viewer` | File viewer and share |
| `/subscription` | Paywall and checkout |
| `/settings` | Theme, notifications, dev paywall switch |
| `/profile-edit` | Edit profile |
| `/projects`, `/projects/edit` | Projects list and form |
| `/notes`, `/notes/edit` | Notes list and form |
| `/demo` | Template preview, disabled in production |
| `+not-found` | Fallback screen |

The tab bar is custom (`src/components/StudyTabBar.tsx`): blurred, floating, with animated icons and press feedback.

## Data flow

1. Screens load from AsyncStorage through `localStore.ts`. Keys use the uid, or `local` when signed out.
2. Saves write locally first, then try Firestore or Storage. A failed cloud write does not lose the local copy.
3. The subscription state comes only from a Firestore snapshot of `users/{uid}/subscription/current`.
4. AI and export calls go to Cloud Functions, which check Plus on the server.

## Payments

- Web: `createCheckout` makes a Stripe Checkout session; `stripeWebhook` updates the subscription document.
- Mobile: Superwall paywall runs when a Superwall key is set and the app is not in Expo Go.
- No keys: the app shows a local test paywall. Its device flag never sets `active` to true.

## AI

`generateStudySet` and `generateStudyMaterial` call Baidu Qianfan ERNIE (`ernie-4.0-turbo-8k` by default).
The model name is set by the `QIANFAN_MODEL` parameter. Output is parsed and cleaned before it returns.
