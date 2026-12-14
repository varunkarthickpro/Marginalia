# Marginalia

### 🔗 Live website: **[varunkarthickpro.github.io/Marginalia](https://varunkarthickpro.github.io/Marginalia/)**

A progress-based, spoiler-free reading companion. Track how far you are through a physical book,
e-book or audiobook, write short notes in the margin, and read notes from other readers —
**but only the ones written at or before your current position.** Move your progress forward
and notes unlock in real time.

## Features
- **Spoiler gate** — a note is shown only when `note.progress_pct ≤ your progress`; notes ahead stay locked and are never sent to the browser.
- **Locked-notes teaser** — see how many notes lie ahead and where the next one unlocks, without seeing them.
- **Enchanted bookshelf** — books stand as spines on a gothic bookcase; click one and it floats off the shelf and opens on paper pages.
- **Progress & margin notes** — 0–100% slider or page number, 280-character notes with mood tags, public or private journal.
- **Spoiler flags** — a note flagged by two readers is blurred until you choose to reveal it.
- **Open Library search** — add any book, with its cover, from a public database of millions of books.
- **Micro-Trope Lounges** — find readers of your favourite tropes and see what they're reading and how far along they are.

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Lucide icons |
| Animation & UI | GSAP, Lenis smooth scroll, Vanta.js (three.js), React Bits |
| Backend | Node.js, Express REST API |
| Database | PostgreSQL |
| Book data | Open Library API |
| Testing & deployment | Node test runner, GitHub Actions, GitHub Pages |
