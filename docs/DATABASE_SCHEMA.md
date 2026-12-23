# Database schema

## Firestore

All data sits under `users/{uid}`.

| Path | Fields |
| --- | --- |
| `users/{uid}` | `name`, `displayName`, `email`, `photoURL?`, `university?`, `department?`, `level?`, `semester?`, `createdAt`, `updatedAt` |
| `users/{uid}/subscription/current` | `active: boolean`, `status: string`, `plan: 'Plus' \| 'Free'`, `stripeCustomerId?`, `stripeSubscriptionId?`, `currentPeriodEnd?`, `updatedAt` |
| `users/{uid}/files/{docId}` | File metadata: `id`, `name`, `kind`, `mimeType?`, `size?`, `localUri?`, `remoteUrl?`, `storagePath?`, `createdAt`, `updatedAt` |
| `users/{uid}/projects/{docId}` | `id`, `name`, `description`, `plan`, `color`, `deadline`, `templateId?`, `createdAt`, `updatedAt` |
| `users/{uid}/notes/{docId}` | `id`, `title`, `body`, `templateId?`, `createdAt`, `updatedAt` |
| `users/{uid}/planner/{docId}` | `id`, `title`, `type: 'assignment' \| 'exam'`, `course`, `dueAt`, `completed`, `reminderId?`, `createdAt`, `updatedAt` |

Rules:

- The owner can read and write everything under `users/{uid}`.
- `subscription` is read-only for the owner. Only the server (Admin SDK) can write it.
- All other paths are closed.

## Storage

| Path | Access |
| --- | --- |
| `users/{uid}/files/{fileId}.{ext}` | Read and write by owner |
| `users/{uid}/generated/{kind}-{timestamp}.{ext}` | Read by owner, write by server only |

Generated files from `generateStudyMaterial` get a download token and a URL.

## Local storage (AsyncStorage)

Keys use the prefix `studymate:v1:{uid|local}:`.
Device-wide keys use `studymate:v1:device:`.

| Key | Value |
| --- | --- |
| `studymate:v1:{scope}:profile` | Profile object |
| `studymate:v1:{scope}:files` | File list |
| `studymate:v1:{scope}:projects` | Projects list |
| `studymate:v1:{scope}:notes` | Notes list |
| `studymate:v1:{scope}:planner` | Planner list |
| `studymate:v1:{scope}:notification-prefs` | `{ enabled, assignments, exams }` |
| `studymate:v1:device:theme` | Theme choice |
| `studymate:v1:device:dev-paywall-flag` | Local test paywall switch (never unlocks Plus) |

## Reminder timing

- Assignment: 1 day before `dueAt`, at 09:00 local time.
- Exam: on the exam date at 09:00 local time.
- Reminder ids are saved on the planner item so they can be cancelled.
