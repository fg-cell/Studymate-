# Security

## Secrets

- App keys are `EXPO_PUBLIC_*` values. They are visible in the client bundle. Never put secret keys there.
- Server secrets live in Firebase Functions secrets: `QIANFAN_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
- `.env` is git ignored. `.env.example` holds placeholders only.
- The Qianfan API key that was shared earlier in chat is compromised. Create a new key and never reuse the old one.

## Access control

- Firestore rules let a signed-in user read and write only `users/{uid}`.
- The subscription document is readable by the owner and writable only by the Admin SDK.
- Storage rules let a user read and write only `users/{uid}/files`. Generated files are written by the server only.
- Everything else is denied.

## Plus checks

- Plus is read from the Firestore subscription document.
- Cloud Functions check Plus on the server before AI calls.
- The local test paywall flag is stored per device. It changes only the paywall preview and never sets `active` to true.
- A client cannot fake Plus by editing local storage.

## Payments

- Stripe webhook signatures are checked with the signing secret.
- Checkout sessions carry the user id in `client_reference_id`, `metadata` and `subscription_data.metadata`.
- Stripe secret keys never reach the app.

## AI input

- Notes text must be 20 to 20,000 characters.
- AI output is parsed and cleaned: fixed max counts, valid answer index, non-empty strings.
- The QR code or prompt text is sent only to the Cloud Function, which calls Qianfan with the server key.

## Known risks to review

- Firestore and Storage rules are in the repo but not deployed yet. Deploy them with your approval.
- Superwall entitlements do not update Firestore by themselves. Without a link, store purchases will not unlock server AI checks.
- `EXPO_PUBLIC_*` keys are not secret. Limit each key in its provider console.
