# API documentation

## Cloud Functions

Region: `EXPO_PUBLIC_FUNCTIONS_REGION`, default `us-central1`.

### `generateStudySet` (callable)

Needs: signed-in user with Plus.

Request:

```json
{ "text": "notes text, 20 to 20000 characters" }
```

Response:

```json
{
  "summary": "string",
  "flashcards": [{ "question": "string", "answer": "string" }],
  "quiz": [
    {
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "answerIndex": 0,
      "explanation": "string (optional)"
    }
  ]
}
```

Limits: up to 12 flashcards and 8 quiz questions after cleanup.

Errors: `unauthenticated`, `permission-denied`, `invalid-argument`, `failed-precondition`, `unavailable`, `internal`.

### `generateStudyMaterial` (callable)

Needs: signed-in user with Plus.

Request:

```json
{ "kind": "pdf", "text": "notes text" }
```

`kind` is `pdf` or `slides`.

Response:

```json
{ "url": "https://firebasestorage.googleapis.com/..." }
```

The file is saved at `users/{uid}/generated/pdf-{timestamp}.pdf` or `slides-{timestamp}.pptx`.

### `createCheckout` (callable)

Needs: signed-in user. No Plus needed.

Request: none (empty object).

Response:

```json
{ "url": "https://checkout.stripe.com/..." }
```

Uses `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `APP_URL`.
Success URL: `{APP_URL}/subscription?checkout=success`. Cancel URL: `{APP_URL}/subscription?checkout=cancel`.

### `stripeWebhook` (HTTP)

Method: POST. Header: `stripe-signature`.

Events handled:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Writes `users/{uid}/subscription/current` with `active`, `status`, `plan` and Stripe ids.

## AI provider

- Endpoint: `https://qianfan.baidubce.com/v2/chat/completions`
- Auth: `Authorization: Bearer <QIANFAN_API_KEY>`
- Model: `QIANFAN_MODEL` (default `ernie-4.0-turbo-8k`)
- Temperature 0.4, max tokens 2048.

## Client services

| Module | Exports |
| --- | --- |
| `services/auth` | `AuthProvider`, `useAuth` |
| `services/subscription` | `SubscriptionProvider`, `useSubscription` |
| `services/cloud` | Firestore helpers, `fetchSubscriptionCloud`, `createUserDoc` |
| `services/localStore` | `readJson`, `writeJson`, namespaced keys |
| `services/library` | `listFiles`, file metadata helpers |
| `services/libraryActions` | `pickAndSaveFile`, `shareLocalFile` |
| `services/ai` | `generateStudySet`, `generateStudyMaterial` calls |
| `services/payments` | `startCheckout`, platform selection |
| `services/notifications` | Permission, schedule, cancel, tap listener |
| `services/pdf` | Local PDF helpers |
