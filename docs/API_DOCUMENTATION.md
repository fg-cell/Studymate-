# API documentation

## Convex backend

Backend runs on Convex. Auth uses Firebase Auth tokens verified by Convex.

Convex functions are in `convex/`:

- `ai.ts` — `generateStudySet`, `generateStudyMaterial` (Plus only)
- `chat.ts` — `send`, `replyFor` (in-app chat)
- `subscriptions.ts` — `setSubscription`, `getSubscription`
- `http.ts` — `/chat-history` endpoint

## AI functions

### `generateStudySet` (action)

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

### `generateStudyMaterial` (action)

Needs: signed-in user with Plus.

Request:

```json
{ "kind": "pdf", "text": "notes text" }
```

`kind` is `pdf` or `slides`.

Response:

```json
{ "url": "https://...convex.cloud/api/storage/..." }
```

The file is saved in Convex storage. The URL points to the generated PDF or PPTX.

### `send` (mutation)

Needs: signed-in user.

Request:

```json
{ "conversationId": "optional", "text": "message", "provider": "openrouter" }
```

Response:

```json
{ "conversationId": "id", "reply": "string", "provider": "openrouter" }
```

### `/chat-history` (HTTP endpoint)

Method: GET. Header: `Authorization: Bearer <CHAT_HISTORY_API_KEY>`.

Query: `uid` (required).

Returns the stored chat history for that user.

## AI provider

- OpenRouter is tried first when `OPENROUTER_API_KEY` is set. It fetches free models and picks a working one.
- Qianfan is used as fallback.
- DeepSeek is available when its key is set.
- Model: set by `OPENROUTER_MODEL` or `OPENROUTER_MODELS`. Default probes free models.
- Temperature 0.4, max tokens 1024 for chat, 3000 for study sets.

## Client services

| Module | Exports |
| --- | --- |
| `services/auth` | `AuthProvider`, `useAuth` |
| `services/subscription` | `SubscriptionProvider`, `useSubscription` |
| `services/convex` | Convex client helpers |
| `services/localStore` | `readJson`, `writeJson`, namespaced keys |
| `services/library` | `listFiles`, file metadata helpers |
| `services/libraryActions` | `pickAndSaveFile`, `shareLocalFile` |
| `services/ai` | `generateStudySet`, `generateStudyMaterial` calls |
| `services/payments` | `startCheckout`, platform selection |
| `services/notifications` | Permission, schedule, cancel, tap listener |
| `services/pdf` | Local PDF helpers |