# Technical assessment

## Scope

Rebuild StudyMate as an Expo SDK 58 app with Firebase, Baidu Qianfan AI, Stripe and Superwall, with a premium design system.

## Choices

| Area | Choice | Reason |
| --- | --- | --- |
| Framework | Expo SDK 58, Expo Router, React Native 0.88, React 19 | Current SDK; file routes; web and mobile from one code base |
| Language | TypeScript strict | Fewer runtime bugs; 0 type errors |
| State and data | Local first with AsyncStorage, best-effort cloud sync | App works without network or keys; saves never fail on cloud errors |
| Auth | Firebase Auth email/password and Google | Meets the brief; no Supabase |
| Payments | Stripe Checkout on web, Superwall on mobile | Matches the module spec; server-verified Plus |
| AI | Baidu Qianfan via Cloud Function | Key stays on the server; Plus is checked on the server |
| PDF | `react-native-pdf` in a dev build, lazy load | Not in Expo Go; web shows an info card |
| Functions | Firebase Cloud Functions v2, TypeScript | Same project as Auth, Firestore and Storage |
| Tests | Jest with `jest-expo` on pure modules | Fast checks without a device |

## Two payment systems

The original brief asked about two competing payment systems. The module spec names both Stripe and Superwall, so both are kept:

- Stripe is used for web checkout and writes the subscription with a webhook.
- Superwall is used for the mobile paywall and needs only platform keys.

The app reads one source of truth: the Firestore subscription document. Superwall needs a webhook or entitlement sync before store purchases count on the server. This is listed as a gap, not hidden.

## Risks and limits

1. Rules and Cloud Functions are written but not deployed. Deploy needs your approval.
2. Cloud data is not pulled back on a new device. Local data is the only read source in this version.
3. Superwall purchases do not update Firestore yet.
4. `functions/` was not built or typechecked in this workspace (dependencies not installed).
5. No device, emulator or browser click-through check was done.
6. App icon, splash image and adaptive icon are template placeholders.
7. The old Qianfan key is compromised and must not be reused.

## Check results

- `npx tsc --noEmit`: 0 errors.
- `npx eslint src tests`: 0 errors, 0 warnings.
- `npx jest --ci`: 4 suites, 27 tests pass.
- `npx expo export --platform web`: success.
- Dev server start: HTTP 200 on localhost.

## Next steps

1. Add real keys to `.env`, create a new Qianfan key.
2. Deploy rules and functions after approval.
3. Add a Superwall webhook to write the subscription document.
4. Add cloud pull/merge for new devices.
5. Replace brand assets. Build with EAS and test on a device.
