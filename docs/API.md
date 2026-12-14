# Marginalia REST API contract

The frontend talks only to `src/api/index.js`. With no `VITE_API_URL` set it uses
`localAdapter` (localStorage). With `VITE_API_URL=/api` (what `npm run dev:full` sets) it uses
`httpAdapter`, which calls the Express + PostgreSQL server in `server/`.

All bodies are JSON. Errors are `{ "message": "…" }` with a 4xx/5xx status.
Auth is a simple session cookie (`mrg_uid`); requests without one act as the seeded demo user
(`DEMO_USER_ID`, default `u_me`). Swap in real auth (OAuth, passwords) before going public.

| Method | Path | Body / query | Returns |
|---|---|---|---|
| GET | `/health` | – | `{ ok: true }` (checks the DB) |
| GET | `/session` | – | `{ id, username }` |
| POST | `/session` | `{ username }` | find-or-create user, sets the cookie |
| GET | `/books` | – | `Book[]` each with `myProgress` |
| POST | `/books` | `{ title, author, totalPages, coverId?, olKey? }` (cover/key from Open Library) | `Book` |
| PUT | `/books/:id/progress` | `{ progress_pct }` | `{ bookId, progress }` |
| GET | `/books/:id/notes` | `?progress=42.5` (optional) | `{ visible: Note[], lockedCount, nextUnlockAt }` |
| POST | `/books/:id/notes` | `{ text, mood, visibility, progressPct? }` | `Note` (anchored to `progressPct`, else the stored progress) |
| POST | `/notes/:id/flag` | – | `Note` (toggles the viewer's flag) |
| GET | `/prefs` | – | `{ selectedBookId, myTropes[] }` |
| PATCH | `/prefs` | partial prefs | prefs |
| GET | `/lounges/readers` | – | `Reader[]` `{ id, username, tropes[], bookId, book, progress, updatedAt, isMe }` |

## Gating rules (must be enforced on the server)

1. A viewer always sees their own notes (public and private).
2. Other users' private notes are never returned.
3. Other users' public notes are returned only when `note.progress_pct <= viewer.progress_pct`.
4. Locked notes are never sent — only `lockedCount` and `nextUnlockAt`.
5. Notes with 2+ distinct flags carry `isFlaggedSpoiler: true` and are blurred by the client.

Progress is self-reported: the server validates `?progress=` (0–100) and uses it so the feed follows
the slider live; without it, the stored `reading_progress` row is used. Gating protects readers from
accidental spoilers, not from themselves. Implementation: `server/app.js`; the same rules in JS: `src/lib/gating.js`.

### Note shape
```json
{
  "id": "…", "bookId": "…", "userId": "…", "username": "orbitalnora",
  "progress_pct": 42, "mood": "Mind Blown", "text": "…",
  "visibility": "public", "createdAt": "ISO-8601",
  "flagCount": 0, "isFlaggedSpoiler": false, "flaggedByMe": false
}
```
