# Marginalia REST API contract

The frontend talks only to `src/api/index.js`. With no `VITE_API_URL` set it uses
`localAdapter` (localStorage). Set `VITE_API_URL=https://your-host/api` and it switches
to `httpAdapter`, which expects the endpoints below. All bodies are JSON; auth is a session cookie.

| Method | Path | Body / query | Returns |
|---|---|---|---|
| GET | `/session` | – | `{ id, username }` |
| GET | `/books` | – | `Book[]` each with `myProgress` |
| POST | `/books` | `{ title, author, totalPages }` | `Book` |
| PUT | `/books/:id/progress` | `{ progress_pct }` | `{ bookId, progress }` |
| GET | `/books/:id/notes` | `?progress=42.5` | `{ visible: Note[], lockedCount, nextUnlockAt }` |
| POST | `/books/:id/notes` | `{ text, mood, visibility }` | `Note` (anchored to the stored progress) |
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

On the server, prefer the stored `reading_progress` row over the `?progress=` query value.
The shared pure function `src/lib/gating.js` documents the exact logic; see `server/schema.sql` for SQL.

### Note shape
```json
{
  "id": "…", "bookId": "…", "userId": "…", "username": "orbitalnora",
  "progress_pct": 42, "mood": "Mind Blown", "text": "…",
  "visibility": "public", "createdAt": "ISO-8601",
  "flagCount": 0, "isFlaggedSpoiler": false, "flaggedByMe": false
}
```
