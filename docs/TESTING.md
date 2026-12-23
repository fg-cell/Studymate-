# Testing

## Commands

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint src
npm run test        # jest
```

`npx expo lint` can hang on this setup. Run ESLint directly.

## What is tested

Tests live in `tests/` and run with the `jest-expo` preset.

| File | Covers |
| --- | --- |
| `tests/templates.test.ts` | Template catalog: ids, titles, content, project colors |
| `tests/reminders.test.ts` | Reminder date rules, title and body text |
| `tests/validation.test.ts` | Email, password, planner title and date checks |
| `tests/format.test.ts` | Date, time, greeting, kind labels, scan file name |

Current result: 4 suites, 27 tests, all pass.

Only pure code is unit tested. Screens, Firebase calls and native modules need a device or emulator.

## What is not tested here

- No device or emulator run.
- No Cloud Functions build or emulator test. `functions/node_modules` is not installed.
- No Firebase live tests. Rules and functions are not deployed.
- No UI screenshots or browser click-through.

## Manual checks to do on a device

1. Sign up, sign out, sign in, reset password.
2. Google sign-in with real OAuth client ids.
3. Upload and scan a file; open it in the viewer (development build).
4. Add a planner item; allow notifications; check the reminder.
5. Run AI tools as Free (lock card) and as Plus (result).
6. Pay with Stripe test card; check the subscription document and Plus state.
