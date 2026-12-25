# Environment setup

## Requirements

- Node.js 20 or newer (this workspace runs Node 26).
- npm 10 or newer.
- For Android: Android Studio, an emulator or a device, and Expo Go or a development build.
- Convex deployment (`npx convex dev` sets it up).
- A Baidu Qianfan API key for AI (optional; OpenRouter preferred).
- Optional: Stripe account, Superwall account.

## App environment

Copy the example file and fill it:

```bash
cp .env.example .env
```

Variables:

| Name | Use |
| --- | --- |
| `EXPO_PUBLIC_ENV` | `development`, `staging` or `production`. `production` turns off `/demo`. |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Firebase web app key (kept for Firebase Auth sign-in). |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase auth domain (kept for Firebase Auth). |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project id (kept for Firebase Auth). |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Storage bucket (kept for Firebase Auth). |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Sender id (kept for Firebase Auth). |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | App id (kept for Firebase Auth). |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google OAuth web client id (used with Firebase Auth). |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Google OAuth Android client id (used with Firebase Auth). |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google OAuth iOS client id (used with Firebase Auth). |
| `EXPO_PUBLIC_SUPERWALL_ANDROID_KEY` | Superwall Android key. |
| `EXPO_PUBLIC_SUPERWALL_IOS_KEY` | Superwall iOS key. |
| `EXPO_PUBLIC_SUPERWALL_PLACEMENT_ID` | Superwall placement, default `subscription`. |
| `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (optional). |
| `EXPO_PUBLIC_FUNCTIONS_REGION` | Ignored — Convex does not use regions. |
| `EXPO_PUBLIC_CONVEX_URL` | Your Convex deployment URL, for example `https://flexible-corgi-737.convex.cloud`. |
| `EXPO_PUBLIC_CONVEX_SITE_URL` | Your Convex site URL, for example `https://flexible-corgi-737.convex.site`. |

RESTART the dev server after you change `.env`.

Firebase Auth variables are kept for Firebase Auth sign-in. Convex verifies Firebase ID tokens with `FIREBASE_PROJECT_ID`.

## Server secrets and parameters

These are set in Convex, not in `.env`:

| Name | Kind | Use |
| --- | --- | --- |
| `QIANFAN_API_KEY` | Secret | Baidu Qianfan key. Used if OpenRouter key is not set. |
| `DEEPSEEK_API_KEY` | Secret | DeepSeek key. |
| `OPENROUTER_API_KEY` | Secret | OpenRouter key. Preferred. |
| `OPENROUTER_MODEL` | Parameter | Model name, for example `openrouter/free`. |
| `OPENROUTER_MODELS` | Comma list | Model list, for example `openrouter/free,recursive/flint-v1.1:free`. |
| `CHAT_HISTORY_API_KEY` | Secret | Key for the `/chat-history` endpoint. |
| `FIREBASE_PROJECT_ID` | Parameter | Your Firebase project id, for example `study-mate-a5650`. Convex uses it to verify Firebase Auth tokens. |

Use `npx convex env set <NAME> <VALUE>` to set them, or set them in the Convex dashboard.

## Google sign-in

1. Open Google Cloud Console, APIs and Services, Credentials.
2. Create OAuth client ids for Web, Android and iOS.
3. For Android, set the package name `com.studymate.app` and your SHA-1 fingerprint.
4. Add the ids to `.env`.
5. Enable Google in Firebase Auth and add the web client id.

Convex verifies Firebase ID tokens. The Firebase project id must match the token.

## Rules

Do not deploy rules until you approve the change to your live project. Use `npx convex data ...` to inspect data, and the Convex dashboard for rule editing.