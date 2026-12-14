# Marginalia

Track how far you are through a physical book, e-book or audiobook, jot down margin notes,
and read notes from other readers — **but only the ones written at or before your current
position.** Move your progress slider forward and notes unlock in real time.

![Dark mode, React + Tailwind](https://img.shields.io/badge/React-19-61dafb) ![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8)

### 🔗 Live website: **[varunkarthickpro.github.io/Marginalia](https://varunkarthickpro.github.io/Marginalia/)**

**Winter Break project** — Varun Karthick K (2023BIFT07AED014) · Anusha K (2023BIFT07AED023) · Humaira Fraziyaa (2023BIFT07AED029)

📄 Presentation: [`docs/MarginaliaPPT.pptx`](docs/MarginaliaPPT.pptx) · Report: [`docs/MarginaliaReport.docx`](docs/MarginaliaReport.docx)

## Run it

### Option A — offline demo (no database)
```bash
npm install
npm run dev          # http://localhost:5173  — data lives in your browser's localStorage
```
Use the ↺ button in the header to reset the demo.

### Option B — full stack (React + Express + PostgreSQL)
```bash
npm install
docker compose up -d     # or use your own Postgres; set DATABASE_URL (see .env.example)
npm run db:setup         # creates tables + loads the demo data (drops existing Marginalia tables!)
npm run dev:full         # API on :4000 + web on :5173 (Vite proxies /api → API)
```
Open http://localhost:5173 — the footer says *“synced to the server”*.
Progress, notes, flags, books and lounge memberships are now stored in Postgres.

Test as a second reader (e.g. Anusha) in another browser/incognito window, from the dev-tools console:
```js
await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'anusha' }) }); location.reload();
```

### Production (one process)
```bash
npm run build:server     # builds the React app pointed at /api
npm start                # Express serves the API and dist/ on PORT (default 4000)
```

### Tests
```bash
npm run test:api         # 12 API tests against a real Postgres (resets the DB to the seed)
```

## Live demo
**https://varunkarthickpro.github.io/Marginalia/** — deployed by GitHub Actions on every push to `main`
(`.github/workflows/deploy.yml`: API tests against Postgres → build → GitHub Pages).
GitHub Pages only hosts static files, so the live demo runs in offline mode: each visitor's data
stays in their own browser. The Express + PostgreSQL backend needs a Node host (Render, Railway, Fly.io…).

## Try this first
1. **Project Hail Mary** opens at 20%: 4 notes visible, banner says *“10 notes locked ahead”*.
2. Drag the slider to 0% → only your private journal note remains.
3. Drag to 100% → notes unlock one by one (10%, 25%, 42%, 50%, 68%, 85%…) with an “unlocked” toast.
4. Type a page number (“Page 200 of 476” → 42%).
5. The note at 68% has 2 spoiler flags, so it’s blurred with a warning and a “Reveal anyway” button.
6. Post a note — it’s anchored to your current %. Toggle **Private journal** to keep it to yourself.
7. Open **Trope Lounges**, pick *Unreliable Narrator*, and join a lounge.

## Look & feel — an enchanted library
- **The page is only the bookshelf** — a gothic arched bookcase with as many shelves as you have books, under a centred, always-moving gold **Marginalia** logo, floating candles and a starry violet night (Vanta.js FOG).
- **Wand cursor** — the pointer is a wand; it trails golden sparks and bursts on click.
- **The book flies and opens** — click a spine: it rises out of the shelf, floats to the centre with a trail of sparks, turns its tooled-leather cover to you and swings open. Left page: progress slider + quill. Right page: the margins (unlocked notes). Close it and it flies back to its slot.
- **Open Library** — "Add books" searches [openlibrary.org](https://openlibrary.org) live (title, author, pages, cover); add one or *Add all* results. Covers are fetched for every book and shown on the cover.
- **Motion stack** — [GSAP](https://gsap.com) (flight timeline, shelf drop-in, logo wave, note reveals), [Lenis](https://github.com/darkroomengineering/lenis) smooth scroll on GSAP's ticker, [React Bits](https://reactbits.dev) `SplitText` + `SpotlightCard`, Vanta.js lazy-loaded. Everything respects `prefers-reduced-motion`.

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
server/
  app.js              # Express routes — gating happens in SQL
  index.js            # starts the API (and serves dist/ when built)
  db.js               # pg Pool (DATABASE_URL)
  setup.js            # schema + demo seed loader (npm run db:setup)
  schema.sql          # PostgreSQL schema
  test/api.test.js    # node:test API tests
docs/API.md           # REST contract
docker-compose.yml    # local Postgres 16
```

## How the backend plugs in
Components only call `api.*` (`src/api/index.js`). If `VITE_API_URL` is set, those calls go to the
REST API (`httpAdapter`); otherwise to localStorage (`localAdapter`). Both return identical shapes,
so no UI code changes between modes. The server never selects locked note text — only a count and
the next unlock position.

Not production-ready yet: sessions are a demo cookie with no password. Add real auth before deploying publicly.

## Tech
React 19 · Vite · Tailwind CSS 3 · lucide-react · GSAP · Lenis · Vanta.js (three r134) · React Bits · Express 5 · PostgreSQL 16 (pg) · localStorage fallback
