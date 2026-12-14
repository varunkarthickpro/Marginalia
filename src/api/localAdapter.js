/**
 * Local adapter — implements the Marginalia API against localStorage.
 *
 * Every method is async and returns plain JSON, exactly like the REST
 * endpoints documented in docs/API.md. To move to a real backend, nothing in
 * the UI changes: set VITE_API_URL and api/index.js swaps in httpAdapter.
 */
import { loadDb, saveDb, resetDb } from './storage';
import { gateNotes, roundPct, withFlagState } from '../lib/gating';
import { CURRENT_USER, MOODS } from '../data/seed';

const clone = (v) => Promise.resolve(structuredClone(v));
const newId = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

class ApiError extends Error {}

export const localAdapter = {
  /** GET /session */
  async getSession() {
    return clone(CURRENT_USER);
  },

  /** GET /books — each book includes the viewer's own progress. */
  async listBooks() {
    const db = loadDb();
    return clone(db.books.map((b) => ({ ...b, myProgress: db.progress[b.id] ?? 0 })));
  },

  /** POST /books */
  async createBook({ title, author, totalPages, coverId, olKey }) {
    const t = String(title ?? '').trim();
    const a = String(author ?? '').trim();
    const pages = Number(totalPages);
    if (!t || !a) throw new ApiError('Title and author are required.');
    if (!Number.isInteger(pages) || pages < 1 || pages > 20000) {
      throw new ApiError('Total pages must be a whole number between 1 and 20,000.');
    }
    const db = loadDb();
    const book = {
      id: newId('b'),
      title: t,
      author: a,
      totalPages: pages,
      coverHue: null, // UI derives a colour from the title
      coverId: Number.isInteger(coverId) ? coverId : null, // Open Library cover id
      olKey: typeof olKey === 'string' ? olKey : null, // Open Library work key, e.g. /works/OL27448W
      tropes: [],
      addedBy: CURRENT_USER.id,
      createdAt: new Date().toISOString(),
    };
    db.books.push(book);
    db.progress[book.id] = 0;
    saveDb(db);
    return clone({ ...book, myProgress: 0 });
  },

  /** PUT /books/:id/progress */
  async setProgress(bookId, pct) {
    const db = loadDb();
    const value = roundPct(pct);
    db.progress[bookId] = value;
    // Keep the current user's lounge entry fresh.
    db.prefs.lastActiveAt = new Date().toISOString();
    saveDb(db);
    return clone({ bookId, progress: value });
  },

  /**
   * GET /books/:id/notes?progress=42
   * Returns ONLY unlocked notes + a locked count. Locked text never leaves here.
   */
  async listNotes(bookId, progressPct) {
    const db = loadDb();
    const notes = db.notes.filter((n) => n.bookId === bookId);
    return clone(gateNotes(notes, CURRENT_USER.id, progressPct));
  },

  /** POST /books/:id/notes — anchored to the reader's current progress. */
  async createNote(bookId, { text, mood, visibility, progressPct }) {
    const body = String(text ?? '').trim();
    if (!body) throw new ApiError('Write something first.');
    if (body.length > 280) throw new ApiError('Notes are limited to 280 characters.');
    if (!MOODS.includes(mood)) throw new ApiError('Pick a mood tag.');
    const db = loadDb();
    // A real server would read progress from reading_progress, not trust the client.
    const anchor = roundPct(progressPct ?? db.progress[bookId] ?? 0);
    const note = {
      id: newId('n'),
      bookId,
      userId: CURRENT_USER.id,
      username: CURRENT_USER.username,
      progress_pct: anchor,
      mood,
      text: body,
      visibility: visibility === 'private' ? 'private' : 'public',
      flaggedBy: [],
      createdAt: new Date().toISOString(),
    };
    db.notes.push(note);
    saveDb(db);
    return clone(withFlagState(note, CURRENT_USER.id));
  },

  /** POST /notes/:id/flag — toggles the viewer's spoiler flag. */
  async toggleFlag(noteId) {
    const db = loadDb();
    const note = db.notes.find((n) => n.id === noteId);
    if (!note) throw new ApiError('Note not found.');
    if (note.userId === CURRENT_USER.id) throw new ApiError("You can't flag your own note.");
    const me = CURRENT_USER.id;
    note.flaggedBy = note.flaggedBy.includes(me)
      ? note.flaggedBy.filter((id) => id !== me)
      : [...note.flaggedBy, me];
    saveDb(db);
    return clone(withFlagState(note, me));
  },

  /** GET /prefs */
  async getPrefs() {
    return clone(loadDb().prefs);
  },

  /** PATCH /prefs */
  async updatePrefs(patch) {
    const db = loadDb();
    db.prefs = { ...db.prefs, ...patch };
    saveDb(db);
    return clone(db.prefs);
  },

  /**
   * GET /lounges/readers — active readers with the book they're on and their %.
   * The current user is included when they've joined at least one lounge.
   */
  async listReaders() {
    const db = loadDb();
    const titleOf = Object.fromEntries(db.books.map((b) => [b.id, b]));
    const rows = db.readers.map((r) => ({ ...r, book: titleOf[r.bookId] ?? null, isMe: false }));
    if (db.prefs.myTropes?.length) {
      const bookId = db.prefs.selectedBookId;
      rows.push({
        id: CURRENT_USER.id,
        username: CURRENT_USER.username,
        tropes: db.prefs.myTropes,
        bookId,
        book: titleOf[bookId] ?? null,
        progress: db.progress[bookId] ?? 0,
        updatedAt: db.prefs.lastActiveAt ?? new Date().toISOString(),
        isMe: true,
      });
    }
    return clone(rows);
  },

  /** DELETE /dev/reset — restore the demo seed (local mode only). */
  async reset() {
    resetDb();
    return clone({ ok: true });
  },
};
