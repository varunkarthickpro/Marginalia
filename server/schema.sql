-- Marginalia — PostgreSQL schema.
-- Applied by `npm run db:setup` (server/setup.js), which DROPS and recreates everything.
-- IDs are TEXT so the readable seed ids (b_phm, u_me …) and generated UUIDs can live together.

DROP TABLE IF EXISTS note_flags, notes, reading_progress, user_tropes, book_tropes, tropes, users, books CASCADE;
DROP TYPE IF EXISTS note_mood, note_visibility CASCADE;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE books (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title        TEXT NOT NULL,
  author       TEXT NOT NULL,
  total_pages  INTEGER NOT NULL CHECK (total_pages BETWEEN 1 AND 20000),
  cover_hue    TEXT,
  cover_id     INTEGER,               -- Open Library cover id (covers.openlibrary.org/b/id/<id>-M.jpg)
  ol_key       TEXT,                  -- Open Library work key, e.g. /works/OL27448W
  added_by     TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  username          TEXT NOT NULL UNIQUE,
  selected_book_id  TEXT REFERENCES books(id) ON DELETE SET NULL,  -- "currently reading" for lounges
  last_active_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE books ADD CONSTRAINT books_added_by_fk FOREIGN KEY (added_by) REFERENCES users(id) ON DELETE SET NULL;

CREATE TABLE tropes (
  id    SERIAL PRIMARY KEY,
  name  TEXT NOT NULL UNIQUE
);

CREATE TABLE book_tropes (
  book_id   TEXT REFERENCES books(id) ON DELETE CASCADE,
  trope_id  INTEGER REFERENCES tropes(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, trope_id)
);

-- Lounge membership
CREATE TABLE user_tropes (
  user_id   TEXT REFERENCES users(id) ON DELETE CASCADE,
  trope_id  INTEGER REFERENCES tropes(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, trope_id)
);

-- One row per user per book; drives spoiler gating.
CREATE TABLE reading_progress (
  user_id       TEXT REFERENCES users(id) ON DELETE CASCADE,
  book_id       TEXT REFERENCES books(id) ON DELETE CASCADE,
  progress_pct  NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, book_id)
);

CREATE TYPE note_mood AS ENUM ('Plot Twist', 'Mind Blown', 'Slow Burn', 'Emotional');
CREATE TYPE note_visibility AS ENUM ('public', 'private');

CREATE TABLE notes (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  book_id       TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  progress_pct  NUMERIC(4,1) NOT NULL CHECK (progress_pct BETWEEN 0 AND 100),
  mood          note_mood NOT NULL,
  text          VARCHAR(280) NOT NULL CHECK (length(trim(text)) > 0),
  visibility    note_visibility NOT NULL DEFAULT 'public',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notes_gating_idx ON notes (book_id, visibility, progress_pct);

CREATE TABLE note_flags (
  note_id     TEXT REFERENCES notes(id) ON DELETE CASCADE,
  user_id     TEXT REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (note_id, user_id)
);

-- Gating (see server/app.js → GET /books/:id/notes). Locked note text never leaves the DB:
--   visible = own notes  OR  (public AND progress_pct <= viewer progress)
--   locked  = COUNT(*), MIN(progress_pct) of other users' public notes above viewer progress
