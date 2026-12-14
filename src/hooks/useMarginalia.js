import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';
import { roundPct } from '../lib/gating';

/**
 * App-wide state for the Reading Room.
 *
 * Progress is stored per book in `progressByBook`, so switching books never
 * gates one book's notes with another book's percentage (which could leak
 * spoilers for a frame).
 */
export function useMarginalia() {
  const [user, setUser] = useState(null);
  const [books, setBooks] = useState([]);
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [progressByBook, setProgressByBook] = useState({});
  const [feed, setFeed] = useState({ visible: [], lockedCount: 0, nextUnlockAt: null });
  const [feedVersion, setFeedVersion] = useState(0); // bump to force a refetch
  const [justUnlocked, setJustUnlocked] = useState(null); // { count, key }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ── Initial load ────────────────────────────────────────────────
  const bootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    let session, bookList, prefs;
    try {
      [session, bookList, prefs] = await Promise.all([api.getSession(), api.listBooks(), api.getPrefs()]);
    } catch (err) {
      setError(err.message || 'Could not reach the Marginalia server.');
      setLoading(false);
      return;
    }
    setUser(session);
    setBooks(bookList);
    setProgressByBook(Object.fromEntries(bookList.map((b) => [b.id, b.myProgress ?? 0])));
    const preferred = bookList.find((b) => b.id === prefs.selectedBookId);
    setSelectedBookId(preferred?.id ?? bookList[0]?.id ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const selectedBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) ?? null,
    [books, selectedBookId],
  );
  const progress = progressByBook[selectedBookId] ?? 0;

  // ── Gated notes feed: refetch whenever book / progress changes ──
  const prevVisibleIds = useRef({ bookId: null, ids: new Set() });
  useEffect(() => {
    if (!selectedBookId) return;
    let alive = true;
    api.listNotes(selectedBookId, progress).catch(() => null).then((result) => {
      if (!result) return;
      if (!alive) return; // ignore stale responses while dragging fast
      // Count notes from OTHER readers that just appeared because progress moved.
      const prev = prevVisibleIds.current;
      if (prev.bookId === selectedBookId) {
        const fresh = result.visible.filter((n) => !prev.ids.has(n.id) && n.userId !== user?.id);
        if (fresh.length) setJustUnlocked({ count: fresh.length, key: Date.now() });
      }
      prevVisibleIds.current = { bookId: selectedBookId, ids: new Set(result.visible.map((n) => n.id)) };
      setFeed(result);
    });
    return () => {
      alive = false;
    };
  }, [selectedBookId, progress, feedVersion, user?.id]);

  // ── Actions ─────────────────────────────────────────────────────
  const selectBook = useCallback((bookId) => {
    setSelectedBookId(bookId);
    setJustUnlocked(null);
    api.updatePrefs({ selectedBookId: bookId });
  }, []);

  // Saving progress is debounced so dragging the slider doesn't send a request per pixel.
  // The feed itself updates instantly because listNotes receives the live percentage.
  const pendingSave = useRef(null); // { bookId, value, timer }
  const flushProgress = useCallback(() => {
    const p = pendingSave.current;
    if (!p) return;
    clearTimeout(p.timer);
    pendingSave.current = null;
    api.setProgress(p.bookId, p.value);
  }, []);
  useEffect(() => flushProgress, [selectedBookId, flushProgress]); // save before switching books / unmount

  const setProgress = useCallback(
    (pct) => {
      if (!selectedBookId) return;
      const value = roundPct(pct);
      setProgressByBook((p) => ({ ...p, [selectedBookId]: value }));
      if (pendingSave.current) clearTimeout(pendingSave.current.timer);
      pendingSave.current = { bookId: selectedBookId, value, timer: setTimeout(flushProgress, 250) };
    },
    [selectedBookId, flushProgress],
  );

  const addBook = useCallback(async (data) => {
    const book = await api.createBook(data);
    setBooks((bs) => [...bs, book]);
    setProgressByBook((p) => ({ ...p, [book.id]: 0 }));
    setSelectedBookId(book.id);
    api.updatePrefs({ selectedBookId: book.id });
    return book;
  }, []);

  const addNote = useCallback(
    async ({ text, mood, visibility }) => {
      const note = await api.createNote(selectedBookId, { text, mood, visibility, progressPct: progress });
      setFeedVersion((v) => v + 1);
      return note;
    },
    [selectedBookId, progress],
  );

  const toggleFlag = useCallback(async (noteId) => {
    await api.toggleFlag(noteId);
    setFeedVersion((v) => v + 1);
  }, []);

  const resetDemo = useCallback(async () => {
    await api.reset();
    prevVisibleIds.current = { bookId: null, ids: new Set() };
    await bootstrap();
    setFeedVersion((v) => v + 1);
  }, [bootstrap]);

  return {
    loading,
    error,
    retry: bootstrap,
    user,
    books,
    progressByBook,
    selectedBook,
    progress,
    feed,
    justUnlocked,
    selectBook,
    setProgress,
    addBook,
    addNote,
    toggleFlag,
    resetDemo,
  };
}
