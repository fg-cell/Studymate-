# Deployment

These steps change your live Firebase project. Run them only when you are ready.

## 1. Build checks

```bash
npm run typecheck
npm run lint
npm run test
```

## 2. Cloud Functions

Functions need the Blaze plan because they call external APIs and write to Storage.

```bash
cd functions
npm install
npm run build
cd ..
```

Set secrets and parameters:

```bash
firebase login
firebase use <your-project-id>

firebase functions:secrets:set QIANFAN_API_KEY
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET

firebase functions:params:set STRIPE_PRICE_ID="price_..."
firebase functions:params:set APP_URL="https://your-app.example"
# Optional:
firebase functions:params:set QIANFAN_MODEL="ernie-4.0-turbo-8k"
```

Deploy:

```bash
firebase deploy --only functions
```

Functions in this repo:

- `generateStudySet` (callable, Plus only)
- `generateStudyMaterial` (callable, Plus only, 120s timeout, 512MiB)
- `createCheckout` (callable, signed-in users)
- `stripeWebhook` (HTTP, Stripe signature checked)

## 3. Rules

```bash
firebase deploy --only firestore:rules,storage:rules
```

Rules files: `firestore.rules`, `storage.rules`.

## 4. Stripe webhook

1. In Stripe Dashboard, add a webhook endpoint with the `stripeWebhook` URL from the deploy output.
2. Send events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
3. Copy the signing secret and set `STRIPE_WEBHOOK_SECRET` again.
4. Create a recurring price for Plus and set `STRIPE_PRICE_ID`.

The webhook writes `users/{uid}/subscription/current`. The app listens to this document to show Plus.

## 5. Superwall

- Set `EXPO_PUBLIC_SUPERWALL_ANDROID_KEY` and `EXPO_PUBLIC_SUPERWALL_IOS_KEY` in `.env`.
- Set the placement id if it is not `subscription`.
- Superwall is mobile only. It does not run in Expo Go.
- Superwall does not write the Firestore subscription document by itself. Add a Superwall webhook or entitlement sync before you sell Plus through the stores, or server AI checks will still see Free.

## 6. App builds

Native folders are generated from `app.json`. Do not edit `android/` or `ios/` by hand.

```bash
npx expo prebuild
eas build --platform android
```

## 7. App config

- Set `EXPO_PUBLIC_ENV=production` for release builds to turn off `/demo`.
- Replace the template app icon, splash image and adaptive icon in `assets/images/`.
- Add each build's signing certificate SHA-1 to the Android OAuth client.
