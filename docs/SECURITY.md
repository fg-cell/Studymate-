# Security

## Secrets

- App keys are `EXPO_PUBLIC_*` values. They are visible in the client bundle. Never put secret keys there.
- Server secrets live in Convex env: `QIANFAN_API_KEY`, `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY`, `CHAT_HISTORY_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
- `.env` is git ignored. `.env.example` holds placeholders only.
- The Qianfan API key that was shared earlier in chat is compromised. Create a new key and never reuse the old one.

## Access control

- Convex data is scoped by user id. A signed-in user reads and writes only their own data.
- The subscription document is readable by the owner and writable only by the server.
- Storage files are written by the server only.
- Everything else is denied.

## Plus checks

- Plus is read from the Convex subscription document.
- Convex actions check Plus on the server before AI calls.
- The local test paywall flag is stored per device. It changes only the paywall preview and never sets `active` to true.
- A client cannot fake Plus by editing local storage.

## Payments

- Stripe webhook signatures are checked with the signing secret.
- Checkout sessions carry the user id in `client_reference_id`, `metadata` and `subscription_data.metadata`.
- Stripe secret keys never reach the app.

## AI input

- Notes text must be 20 to 20,000 characters.
- AI output is parsed and cleaned: fixed max counts, valid answer index, non-empty strings.
- The prompt text is sent only to the Convex action, which calls the AI provider with the server key.

## Known risks to review

- Convex data rules are set in the dashboard. Review them before production.
- Superwall entitlements do not update Convex by themselves. Without a link, store purchases will not unlock server AI checks.
- `EXPO_PUBLIC_*` keys are not secret. Limit each key in its provider console.