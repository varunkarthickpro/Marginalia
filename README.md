# Marginalia — A Progress-Based, Spoiler-Free Reading Companion

Track how far you are through a physical book, e-book or audiobook, jot down margin notes,
and read notes from other readers — **but only the ones written at or before your current
position.** Move your progress slider forward and notes unlock in real time.

![Dark mode, React + Tailwind](https://img.shields.io/badge/React-19-61dafb) ![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8)

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

It works immediately with seeded demo data stored in `localStorage`.
Use the ↺ button in the header to reset the demo.

## Try this first
1. **Project Hail Mary** opens at 20%: 4 notes visible, banner says *“10 notes locked ahead”*.
2. Drag the slider to 0% → only your private journal note remains.
3. Drag to 100% → notes unlock one by one (10%, 25%, 42%, 50%, 68%, 85%…) with an “unlocked” toast.
4. Type a page number (“Page 200 of 476” → 42%).
5. The note at 68% has 2 spoiler flags, so it’s blurred with a warning and a “Reveal anyway” button.
6. Post a note — it’s anchored to your current %. Toggle **Private journal** to keep it to yourself.
7. Open **Trope Lounges**, pick *Unreliable Narrator*, and join a lounge.

## Features
- **Strict spoiler gating** — public notes show only when `note.progress_pct <= your progress_pct`.
- **Locked teaser** — count of hidden notes ahead + next unlock point, never their contents.
- **Progress controller** — 0–100% slider (0.1% steps), page-of-total input, ±1% nudges, amber markers for unlocked notes.
- **Time-capsule feed** — sorted closest-to-you first; username, “At 34%” badge, mood tag, flag button; filter All / Community / My notes.
- **Flag spoiler** — one flag per reader; 2 flags blur the note.
- **Add note** — 280-char limit, mood selector, Public vs Private Journal.
- **Book shelf** — 4 seeded books, search by title/author, add your own book.
- **Micro-Trope Lounges** — filter readers by trope, see their book and %, “x% ahead/behind you” on shared books.

## Project structure
```
src/
  api/
    index.js          # picks local vs HTTP adapter (VITE_API_URL)
    localAdapter.js   # localStorage implementation of the API
    httpAdapter.js    # fetch() implementation for a real REST backend
    storage.js        # versioned localStorage db
  data/seed.js        # books, notes at many %s, readers, tropes, moods
  lib/
    gating.js         # pure spoiler-gating logic (reuse on the server)
    moods.js, format.js
  hooks/useMarginalia.js  # app state + actions
  components/         # Header, BookShelf, BookCover, AddBookModal, ProgressController,
                      # LockedBanner, NotesFeed, NoteCard, AddNoteForm, UnlockToast,
                      # ReadingRoom, TropeLounges
docs/API.md           # REST contract for the backend
server/schema.sql     # PostgreSQL schema + gating query
```

## Plugging in a backend
1. Implement the endpoints in `docs/API.md` (schema in `server/schema.sql`).
2. Enforce gating on the server so locked note text never reaches the client.
3. Create `.env.local` with `VITE_API_URL=http://localhost:4000/api` and restart `npm run dev`.

No UI changes are needed — components only call `api.*`.

## Tech
React 19 · Vite · Tailwind CSS 3 · lucide-react · localStorage
