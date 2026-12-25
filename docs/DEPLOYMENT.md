# Deployment

These steps change your live Convex deployment. Run them only when you are ready.

## 1. Build checks

```bash
npm run typecheck
npm run lint
npm run test
```

## 2. Convex deploy

```bash
npx convex dev --once
```

Set env vars on the Convex dashboard or with the CLI:

```bash
npx convex env set FIREBASE_PROJECT_ID study-mate-a5650
npx convex env set QIANFAN_API_KEY <key>
npx convex env set DEEPSEEK_API_KEY <key>
npx convex env set OPENROUTER_API_KEY <key>
npx convex env set OPENROUTER_MODELS openrouter/free
npx convex env set CHAT_HISTORY_API_KEY <key>
```

## 3. Firebase Auth

Firebase Auth stays for sign-in. The Convex backend verifies Firebase ID tokens. Set `FIREBASE_PROJECT_ID` in Convex env.

## 4. App builds

Native folders are generated from `app.json`. Do not edit `android/` or `ios/` by hand.

```bash
npx expo prebuild
eas build --platform android
```

## 5. App config

- Set `EXPO_PUBLIC_ENV=production` for release builds to turn off `/demo`.
- Replace the template app icon, splash image and adaptive icon in `assets/images/`.
- Add each build's signing certificate SHA-1 to the Android OAuth client.
- Set `EXPO_PUBLIC_CONVEX_URL` and `EXPO_PUBLIC_CONVEX_SITE_URL` in `.env`.