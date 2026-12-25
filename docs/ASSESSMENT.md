# Technical assessment

## Scope

Rebuild StudyMate as an Expo SDK 58 app with Firebase Auth, Convex backend, AI, Stripe and Superwall, with a premium design system.

## Choices

| Area | Choice | Reason |
| --- | --- | --- |
| Framework | Expo SDK 58, Expo Router, React Native 0.88, React 19 | Current SDK; file routes; web and mobile from one code base |
| Language | TypeScript strict | Fewer runtime bugs; 0 type errors |
| State and data | Local first with AsyncStorage, best-effort cloud sync | App works without network or keys; saves never fail on cloud errors |
| Auth | Firebase Auth email/password and Google | Meets the brief; no Supabase |
| Backend | Convex (free plan) | Server functions, storage, and data subscriptions without a paid plan |
| Payments | Stripe Checkout on web, Superwall on mobile | Matches the module spec; server-verified Plus |
| AI | OpenRouter (preferred), Qianfan, DeepSeek | Key stays on the server; Plus is checked on the server |
| PDF | `react-native-pdf` in a dev build, lazy load | Not in Expo Go; web shows an info card |
| Functions | Convex functions in TypeScript | Same project as Auth verification |
| Tests | Jest with `jest-expo` on pure modules | Fast checks without a device |

## Two payment systems

The original brief asked about two competing payment systems. The module spec names both Stripe and Superwall, so both are kept:

- Stripe is used for web checkout and writes the subscription with a webhook.
- Superwall is used for the mobile paywall and needs only platform keys.

The app reads one source of truth: the Convex subscription document. Superwall needs a webhook or entitlement sync before store purchases count on the server. This is listed as a gap, not hidden.

## Risks and limits

1. Convex data is not pulled back on a new device. Local data is the only read source in this version.
2. Superwall purchases do not update Convex yet.
3. No device, emulator or browser click-through check was done.
4. App icon, splash image and adaptive icon need final brand assets.
5. The old Qianfan key is compromised and must not be reused.

## Check results

- `npx tsc --noEmit`: 0 errors.
- `npx eslint src tests`: 0 errors, 0 warnings.
- `npx jest --ci`: 4 suites, 27 tests pass.
- `npx convex dev --once`: functions ready.
- `npx expo export --platform web`: success.
- Dev server start: HTTP 200 on localhost.

## Next steps

1. Add real keys to `.env` and Convex env.
2. Add a Superwall webhook to write the subscription document.
3. Add cloud pull/merge for new devices.
4. Replace brand assets. Build with EAS and test on a device.