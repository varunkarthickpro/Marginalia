/**
 * Recreates the schema and loads the same demo data the frontend uses offline.
 *   npm run db:setup            (uses DATABASE_URL or the local default)
 * WARNING: drops all Marginalia tables first.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createPool } from './db.js';
import { buildSeed, CURRENT_USER, TROPES } from '../src/data/seed.js';

export async function setupDatabase(pool) {
  const schema = await readFile(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8');
  await pool.query(schema);

  const seed = buildSeed();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Tropes
    const tropeId = {};
    for (const name of TROPES) {
      const { rows } = await client.query('INSERT INTO tropes (name) VALUES ($1) RETURNING id', [name]);
      tropeId[name] = rows[0].id;
    }

    // Books (+ their tropes)
    for (const [i, b] of seed.books.entries()) {
      // Stagger created_at so the shelf keeps the seed order (the API sorts by created_at).
      b.createdAt = new Date(new Date(b.createdAt).getTime() + i * 1000).toISOString();
      await client.query(
        'INSERT INTO books (id, title, author, total_pages, cover_hue, created_at) VALUES ($1,$2,$3,$4,$5,$6)',
        [b.id, b.title, b.author, b.totalPages, b.coverHue, b.createdAt],
      );
      for (const t of b.tropes ?? []) {
        if (tropeId[t]) await client.query('INSERT INTO book_tropes VALUES ($1,$2)', [b.id, tropeId[t]]);
      }
    }

    // Users: the demo "you", every note author, every lounge reader, and the seed flaggers.
    const users = new Map([[CURRENT_USER.id, CURRENT_USER.username]]);
    seed.notes.forEach((n) => users.set(n.userId, n.username));
    seed.readers.forEach((r) => users.set(r.id, r.username));
    seed.notes.forEach((n) => n.flaggedBy.forEach((id) => users.set(id, id.replace(/^u_/, ''))));
    for (const [id, username] of users) {
      await client.query('INSERT INTO users (id, username) VALUES ($1,$2)', [id, username]);
    }

    // Lounge readers: current book, progress and tropes
    for (const r of seed.readers) {
      await client.query('UPDATE users SET selected_book_id=$2, last_active_at=$3 WHERE id=$1', [r.id, r.bookId, r.updatedAt]);
      await client.query(
        'INSERT INTO reading_progress (user_id, book_id, progress_pct, updated_at) VALUES ($1,$2,$3,$4)',
        [r.id, r.bookId, r.progress, r.updatedAt],
      );
      for (const t of r.tropes) await client.query('INSERT INTO user_tropes VALUES ($1,$2)', [r.id, tropeId[t]]);
    }

    // The demo user's own progress, selected book and lounge memberships
    for (const [bookId, pct] of Object.entries(seed.progress)) {
      await client.query('INSERT INTO reading_progress (user_id, book_id, progress_pct) VALUES ($1,$2,$3)', [CURRENT_USER.id, bookId, pct]);
    }
    await client.query('UPDATE users SET selected_book_id=$2 WHERE id=$1', [CURRENT_USER.id, seed.prefs.selectedBookId]);
    for (const t of seed.prefs.myTropes) await client.query('INSERT INTO user_tropes VALUES ($1,$2)', [CURRENT_USER.id, tropeId[t]]);

    // Notes and flags
    for (const n of seed.notes) {
      await client.query(
        `INSERT INTO notes (id, book_id, user_id, progress_pct, mood, text, visibility, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [n.id, n.bookId, n.userId, n.progress_pct, n.mood, n.text, n.visibility, n.createdAt],
      );
      for (const uid of n.flaggedBy) await client.query('INSERT INTO note_flags (note_id, user_id) VALUES ($1,$2)', [n.id, uid]);
    }

    await client.query('COMMIT');
    return { books: seed.books.length, notes: seed.notes.length, users: users.size };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Run directly: `node server/setup.js`
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const pool = createPool();
  setupDatabase(pool)
    .then((r) => console.log(`✓ Database ready — ${r.books} books, ${r.notes} notes, ${r.users} users`))
    .catch((err) => {
      console.error('✗ Database setup failed:', err.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
