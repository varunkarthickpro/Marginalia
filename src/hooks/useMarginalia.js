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

  // ── Initial load ────────────────────────────────────────────────
  const bootstrap = useCallback(async () => {
    setLoading(true);
    const [session, bookList, prefs] = await Promise.all([
      api.getSession(),
      api.listBooks(),
      api.getPrefs(),
    ]);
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
    api.listNotes(selectedBookId, progress).then((result) => {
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

  const setProgress = useCallback(
    (pct) => {
      if (!selectedBookId) return;
      const value = roundPct(pct);
      setProgressByBook((p) => ({ ...p, [selectedBookId]: value }));
      api.setProgress(selectedBookId, value);
    },
    [selectedBookId],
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
