-- Marginalia — PostgreSQL schema for the future REST backend.
-- Mirrors the shapes used by src/api/localAdapter.js.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username    TEXT NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE books (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  author       TEXT NOT NULL,
  total_pages  INTEGER NOT NULL CHECK (total_pages BETWEEN 1 AND 20000),
  cover_hue    TEXT,
  added_by     UUID REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tropes (
  id    SERIAL PRIMARY KEY,
  name  TEXT NOT NULL UNIQUE
);

CREATE TABLE book_tropes (
  book_id   UUID REFERENCES books(id) ON DELETE CASCADE,
  trope_id  INTEGER REFERENCES tropes(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, trope_id)
);

-- Lounge membership
CREATE TABLE user_tropes (
  user_id   UUID REFERENCES users(id) ON DELETE CASCADE,
  trope_id  INTEGER REFERENCES tropes(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, trope_id)
);

-- One row per user per book; drives spoiler gating.
CREATE TABLE reading_progress (
  user_id       UUID REFERENCES users(id) ON DELETE CASCADE,
  book_id       UUID REFERENCES books(id) ON DELETE CASCADE,
  progress_pct  NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, book_id)
);

CREATE TYPE note_mood AS ENUM ('Plot Twist', 'Mind Blown', 'Slow Burn', 'Emotional');
CREATE TYPE note_visibility AS ENUM ('public', 'private');

CREATE TABLE notes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id       UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  progress_pct  NUMERIC(4,1) NOT NULL CHECK (progress_pct BETWEEN 0 AND 100),
  mood          note_mood NOT NULL,
  text          VARCHAR(280) NOT NULL,
  visibility    note_visibility NOT NULL DEFAULT 'public',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notes_gating_idx ON notes (book_id, visibility, progress_pct);

CREATE TABLE note_flags (
  note_id     UUID REFERENCES notes(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (note_id, user_id)
);

-- The gating query (run server-side; locked text never leaves the DB):
--   SELECT n.*, COUNT(f.user_id) AS flag_count
--   FROM notes n
--   JOIN reading_progress rp ON rp.book_id = n.book_id AND rp.user_id = $viewer
--   LEFT JOIN note_flags f ON f.note_id = n.id
--   WHERE n.book_id = $book
--     AND (n.user_id = $viewer OR (n.visibility = 'public' AND n.progress_pct <= rp.progress_pct))
--   GROUP BY n.id
--   ORDER BY n.progress_pct DESC, n.created_at DESC;
--
-- Locked teaser:
--   SELECT COUNT(*), MIN(progress_pct) FROM notes n JOIN reading_progress rp ...
--   WHERE n.visibility = 'public' AND n.user_id <> $viewer AND n.progress_pct > rp.progress_pct;
