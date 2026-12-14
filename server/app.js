/**
 * Marginalia REST API (Express + PostgreSQL).
 * Implements the contract in docs/API.md — the same shapes src/api/localAdapter.js returns,
 * so the React app works unchanged against either backend.
 *
 * Spoiler gating happens in SQL: locked note text is never selected, let alone sent.
 */
import express from 'express';
import { CURRENT_USER, FLAG_THRESHOLD, MOODS } from '../src/data/seed.js';

const COOKIE = 'mrg_uid';
const DEFAULT_USER_ID = process.env.DEMO_USER_ID || CURRENT_USER.id;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Progress is self-reported, so it's validated but trusted (it protects readers from accidents, not from themselves). */
function parsePct(value, field = 'progress_pct') {
  const n = Number(value);
  if (value === undefined || value === null || value === '' || !Number.isFinite(n) || n < 0 || n > 100) {
    throw new HttpError(400, `${field} must be a number between 0 and 100.`);
  }
  return Math.round(n * 10) / 10;
}

function readCookie(req, name) {
  const match = (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

/* ---------- row → API shape mappers ---------- */
const toBook = (r) => ({
  id: r.id,
  title: r.title,
  author: r.author,
  totalPages: r.total_pages,
  coverHue: r.cover_hue,
  coverId: r.cover_id ?? null,
  olKey: r.ol_key ?? null,
  tropes: r.tropes ?? [],
  addedBy: r.added_by,
  createdAt: r.created_at,
  myProgress: r.my_progress ?? 0,
});

const toNote = (r) => {
  const flagCount = Number(r.flag_count ?? 0);
  return {
    id: r.id,
    bookId: r.book_id,
    userId: r.user_id,
    username: r.username,
    progress_pct: r.progress_pct,
    mood: r.mood,
    text: r.text,
    visibility: r.visibility,
    createdAt: r.created_at,
    flagCount,
    isFlaggedSpoiler: flagCount >= FLAG_THRESHOLD,
    flaggedByMe: Boolean(r.flagged_by_me),
  };
};

const NOTE_SELECT = `
  SELECT n.*, u.username,
         (SELECT COUNT(*) FROM note_flags f WHERE f.note_id = n.id) AS flag_count,
         EXISTS (SELECT 1 FROM note_flags f WHERE f.note_id = n.id AND f.user_id = $1) AS flagged_by_me
  FROM notes n JOIN users u ON u.id = n.user_id`;

export function createApp(pool) {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

  /* ---------- session: cookie → user (demo default when absent) ---------- */
  app.use(
    '/api',
    wrap(async (req, res, next) => {
      const id = readCookie(req, COOKIE) || DEFAULT_USER_ID;
      const { rows } = await pool.query('SELECT id, username FROM users WHERE id = $1', [id]);
      req.user = rows[0] ?? null;
      if (!req.user && req.path !== '/session' && req.path !== '/health') {
        throw new HttpError(401, 'Not signed in. POST /api/session with { username } first.');
      }
      next();
    }),
  );

  const touch = (userId) => pool.query('UPDATE users SET last_active_at = now() WHERE id = $1', [userId]);

  const api = express.Router();

  api.get('/health', wrap(async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  }));

  /** GET /session */
  api.get('/session', (req, res) => {
    if (!req.user) throw new HttpError(401, 'Not signed in.');
    res.json(req.user);
  });

  /** POST /session { username } — find-or-create a user and set the cookie (handy for testing as Anusha vs you). */
  api.post('/session', wrap(async (req, res) => {
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{2,30}$/.test(username)) {
      throw new HttpError(400, 'Username must be 2–30 characters: letters, numbers, dot, dash or underscore.');
    }
    const { rows } = await pool.query(
      `INSERT INTO users (username) VALUES ($1)
       ON CONFLICT (username) DO UPDATE SET last_active_at = now()
       RETURNING id, username`,
      [username],
    );
    res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(rows[0].id)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
    res.json(rows[0]);
  }));

  /** GET /books */
  api.get('/books', wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT b.*, COALESCE(rp.progress_pct, 0) AS my_progress,
              COALESCE(ARRAY(SELECT t.name FROM book_tropes bt JOIN tropes t ON t.id = bt.trope_id
                             WHERE bt.book_id = b.id ORDER BY t.name), '{}') AS tropes
       FROM books b
       LEFT JOIN reading_progress rp ON rp.book_id = b.id AND rp.user_id = $1
       ORDER BY b.created_at, b.title`,
      [req.user.id],
    );
    res.json(rows.map(toBook));
  }));

  /** POST /books { title, author, totalPages } */
  api.post('/books', wrap(async (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    const author = String(req.body?.author ?? '').trim();
    const pages = Number(req.body?.totalPages);
    if (!title || !author) throw new HttpError(400, 'Title and author are required.');
    if (!Number.isInteger(pages) || pages < 1 || pages > 20000) {
      throw new HttpError(400, 'Total pages must be a whole number between 1 and 20,000.');
    }
    const coverId = Number.isInteger(req.body?.coverId) ? req.body.coverId : null;
    const olKey = typeof req.body?.olKey === 'string' && /^\/works\/OL\d+W$/.test(req.body.olKey) ? req.body.olKey : null;
    const { rows } = await pool.query(
      'INSERT INTO books (title, author, total_pages, cover_id, ol_key, added_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [title, author, pages, coverId, olKey, req.user.id],
    );
    await pool.query('INSERT INTO reading_progress (user_id, book_id, progress_pct) VALUES ($1,$2,0)', [req.user.id, rows[0].id]);
    res.status(201).json(toBook({ ...rows[0], my_progress: 0, tropes: [] }));
  }));

  async function assertBook(bookId) {
    const { rowCount } = await pool.query('SELECT 1 FROM books WHERE id = $1', [bookId]);
    if (!rowCount) throw new HttpError(404, 'Book not found.');
  }

  /** PUT /books/:id/progress { progress_pct } */
  api.put('/books/:id/progress', wrap(async (req, res) => {
    await assertBook(req.params.id);
    const pct = parsePct(req.body?.progress_pct);
    await pool.query(
      `INSERT INTO reading_progress (user_id, book_id, progress_pct, updated_at) VALUES ($1,$2,$3, now())
       ON CONFLICT (user_id, book_id) DO UPDATE SET progress_pct = EXCLUDED.progress_pct, updated_at = now()`,
      [req.user.id, req.params.id, pct],
    );
    await touch(req.user.id);
    res.json({ bookId: req.params.id, progress: pct });
  }));

  /** Viewer's progress: the ?progress= value if given (the slider is live), else the stored row. */
  async function viewerProgress(req) {
    if (req.query.progress !== undefined) return parsePct(req.query.progress, 'progress');
    const { rows } = await pool.query(
      'SELECT progress_pct FROM reading_progress WHERE user_id = $1 AND book_id = $2',
      [req.user.id, req.params.id],
    );
    return rows[0]?.progress_pct ?? 0;
  }

  /** GET /books/:id/notes?progress=42 — the spoiler gate. */
  api.get('/books/:id/notes', wrap(async (req, res) => {
    await assertBook(req.params.id);
    const progress = await viewerProgress(req);
    const [visible, locked] = await Promise.all([
      pool.query(
        `${NOTE_SELECT}
         WHERE n.book_id = $2
           AND (n.user_id = $1 OR (n.visibility = 'public' AND n.progress_pct <= $3))
         ORDER BY n.progress_pct DESC, n.created_at DESC`,
        [req.user.id, req.params.id, progress],
      ),
      // Only a count and the next position — never the text.
      pool.query(
        `SELECT COUNT(*)::int AS locked_count, MIN(progress_pct) AS next_unlock_at
         FROM notes
         WHERE book_id = $2 AND visibility = 'public' AND user_id <> $1 AND progress_pct > $3`,
        [req.user.id, req.params.id, progress],
      ),
    ]);
    res.json({
      visible: visible.rows.map(toNote),
      lockedCount: locked.rows[0].locked_count,
      nextUnlockAt: locked.rows[0].next_unlock_at,
    });
  }));

  /** POST /books/:id/notes { text, mood, visibility, progressPct? } — anchored to the reader's position. */
  api.post('/books/:id/notes', wrap(async (req, res) => {
    await assertBook(req.params.id);
    const text = String(req.body?.text ?? '').trim();
    if (!text) throw new HttpError(400, 'Write something first.');
    if (text.length > 280) throw new HttpError(400, 'Notes are limited to 280 characters.');
    if (!MOODS.includes(req.body?.mood)) throw new HttpError(400, 'Pick a mood tag.');
    const visibility = req.body?.visibility === 'private' ? 'private' : 'public';

    let anchor;
    if (req.body?.progressPct !== undefined) {
      anchor = parsePct(req.body.progressPct, 'progressPct');
    } else {
      const { rows } = await pool.query(
        'SELECT progress_pct FROM reading_progress WHERE user_id = $1 AND book_id = $2',
        [req.user.id, req.params.id],
      );
      anchor = rows[0]?.progress_pct ?? 0;
    }

    const { rows } = await pool.query(
      `INSERT INTO notes (book_id, user_id, progress_pct, mood, text, visibility)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.params.id, req.user.id, anchor, req.body.mood, text, visibility],
    );
    await touch(req.user.id);
    res.status(201).json(toNote({ ...rows[0], username: req.user.username, flag_count: 0, flagged_by_me: false }));
  }));

  /** POST /notes/:id/flag — toggles the viewer's spoiler flag. */
  api.post('/notes/:id/flag', wrap(async (req, res) => {
    const { rows } = await pool.query('SELECT user_id, visibility FROM notes WHERE id = $1', [req.params.id]);
    if (!rows[0] || (rows[0].visibility !== 'public' && rows[0].user_id !== req.user.id)) {
      throw new HttpError(404, 'Note not found.');
    }
    if (rows[0].user_id === req.user.id) throw new HttpError(400, "You can't flag your own note.");

    const removed = await pool.query('DELETE FROM note_flags WHERE note_id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (!removed.rowCount) {
      await pool.query('INSERT INTO note_flags (note_id, user_id) VALUES ($1,$2)', [req.params.id, req.user.id]);
    }
    const note = await pool.query(`${NOTE_SELECT} WHERE n.id = $2`, [req.user.id, req.params.id]);
    res.json(toNote(note.rows[0]));
  }));

  async function readPrefs(userId) {
    const { rows } = await pool.query(
      `SELECT u.selected_book_id, u.last_active_at,
              COALESCE(ARRAY(SELECT t.name FROM user_tropes ut JOIN tropes t ON t.id = ut.trope_id
                             WHERE ut.user_id = u.id ORDER BY t.name), '{}') AS my_tropes
       FROM users u WHERE u.id = $1`,
      [userId],
    );
    const r = rows[0];
    return { selectedBookId: r.selected_book_id, myTropes: r.my_tropes, lastActiveAt: r.last_active_at };
  }

  /** GET /prefs */
  api.get('/prefs', wrap(async (req, res) => res.json(await readPrefs(req.user.id))));

  /** PATCH /prefs { selectedBookId?, myTropes? } */
  api.patch('/prefs', wrap(async (req, res) => {
    const { selectedBookId, myTropes } = req.body ?? {};
    if (selectedBookId !== undefined) {
      await assertBook(selectedBookId);
      await pool.query('UPDATE users SET selected_book_id = $2, last_active_at = now() WHERE id = $1', [req.user.id, selectedBookId]);
    }
    if (myTropes !== undefined) {
      if (!Array.isArray(myTropes)) throw new HttpError(400, 'myTropes must be an array.');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM user_tropes WHERE user_id = $1', [req.user.id]);
        await client.query(
          `INSERT INTO user_tropes (user_id, trope_id)
           SELECT $1, id FROM tropes WHERE name = ANY($2::text[])`,
          [req.user.id, myTropes],
        );
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }
    res.json(await readPrefs(req.user.id));
  }));

  /** GET /lounges/readers — everyone who has joined at least one lounge. */
  api.get('/lounges/readers', wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT u.id, u.username, u.selected_book_id, u.last_active_at,
              COALESCE(rp.progress_pct, 0) AS progress,
              b.id AS b_id, b.title, b.author, b.total_pages, b.cover_hue, b.created_at AS b_created,
              ARRAY(SELECT t.name FROM user_tropes ut JOIN tropes t ON t.id = ut.trope_id
                    WHERE ut.user_id = u.id ORDER BY t.name) AS tropes
       FROM users u
       LEFT JOIN books b ON b.id = u.selected_book_id
       LEFT JOIN reading_progress rp ON rp.user_id = u.id AND rp.book_id = u.selected_book_id
       WHERE EXISTS (SELECT 1 FROM user_tropes ut WHERE ut.user_id = u.id)
       ORDER BY u.last_active_at DESC`,
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        username: r.username,
        tropes: r.tropes,
        bookId: r.selected_book_id,
        book: r.b_id
          ? { id: r.b_id, title: r.title, author: r.author, totalPages: r.total_pages, coverHue: r.cover_hue, createdAt: r.b_created }
          : null,
        progress: r.progress,
        updatedAt: r.last_active_at,
        isMe: r.id === req.user.id,
      })),
    );
  }));

  app.use('/api', api);
  app.use('/api', (_req, res) => res.status(404).json({ message: 'Not found.' }));

  // Errors → JSON { message } (the frontend's httpAdapter shows this text)
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body.' });
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server.' });
  });

  return app;
}
