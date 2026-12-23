# Environment setup

## Requirements

- Node.js 20 or newer (this workspace runs Node 26).
- npm 10 or newer.
- For Android: Android Studio, an emulator or a device, and Expo Go or a development build.
- Firebase CLI (`npm i -g firebase-tools`) for rules and functions.
- A Firebase project with Auth, Firestore and Storage.
- A Baidu Qianfan API key for AI.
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
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Firebase web app key |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project id |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Storage bucket |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Sender id |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | App id |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google OAuth web client id |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Google OAuth Android client id |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google OAuth iOS client id |
| `EXPO_PUBLIC_SUPERWALL_ANDROID_KEY` | Superwall Android key |
| `EXPO_PUBLIC_SUPERWALL_IOS_KEY` | Superwall iOS key |
| `EXPO_PUBLIC_SUPERWALL_PLACEMENT_ID` | Superwall placement, default `subscription` |
| `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (optional) |
| `EXPO_PUBLIC_FUNCTIONS_REGION` | Cloud Functions region, default `us-central1` |

RESTART the dev server after you change `.env`.

Firebase needs at least `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID` and `EXPO_PUBLIC_FIREBASE_APP_ID`.
Google sign-in needs at least one OAuth client id.

## Server secrets and parameters

These go in Firebase Functions, not in `.env`:

| Name | Kind | Use |
| --- | --- | --- |
| `QIANFAN_API_KEY` | Secret | Baidu Qianfan key |
| `STRIPE_SECRET_KEY` | Secret | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Secret | Stripe webhook signing secret |
| `STRIPE_PRICE_ID` | Parameter | Stripe price for Plus |
| `APP_URL` | Parameter | Public app URL for checkout return links |
| `QIANFAN_MODEL` | Parameter | Model name, default `ernie-4.0-turbo-8k` |

The previous Qianfan key that was shared in chat is compromised. Make a new key. Never reuse the old one.

## Google sign-in

1. Open Google Cloud Console, APIs and Services, Credentials.
2. Create OAuth client ids for Web, Android and iOS.
3. For Android, set the package name `com.studymate.app` and your SHA-1 fingerprint.
4. Add the ids to `.env`.
5. Add the web client id as an authorized client in Firebase Auth, Google provider.

## Firebase Auth providers

- Enable Email/Password.
- Enable Google, then add the web client id.

## Rules and functions

Do not deploy rules or functions until you approve the change to your live project.
See [DEPLOYMENT.md](DEPLOYMENT.md).
