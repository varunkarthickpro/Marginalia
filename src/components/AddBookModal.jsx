import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Library, Loader2, PenLine, Plus, Search, X } from 'lucide-react';
import { useLenis } from 'lenis/react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import { coverUrl, searchBooks } from '../lib/openLibrary';
import { castSparkles } from '../lib/sparkles';

/**
 * Add books two ways:
 *  1. Summon from the library — live search of Open Library; add as many as you like.
 *  2. Write it in by hand — title, author, pages.
 */
export default function AddBookModal({ initialTitle = '', existingKeys = new Set(), onClose, onSubmit }) {
  const [mode, setMode] = useState('library');
  const [query, setQuery] = useState(initialTitle);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [added, setAdded] = useState(() => new Set());
  const [form, setForm] = useState({ title: initialTitle, author: '', totalPages: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const panelRef = useRef(null);
  const searchRef = useRef(null);
  const lenis = useLenis();

  // Freeze the page while the dialog is open, and pop the dialog in.
  useEffect(() => {
    lenis?.stop();
    if (!prefersReducedMotion()) {
      gsap.fromTo(panelRef.current, { y: 30, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' });
    }
    return () => lenis?.start();
  }, [lenis]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (mode === 'library') searchRef.current?.focus();
  }, [mode]);

  // Debounced Open Library search
  useEffect(() => {
    if (mode !== 'library') return undefined;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearchError('');
      return undefined;
    }
    const controller = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        setResults(await searchBooks(q, { limit: 14, signal: controller.signal }));
      } catch (err) {
        if (err.name !== 'AbortError') setSearchError('The library could not be reached. Check your connection, or write the book in by hand.');
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [query, mode]);

  const isOnShelf = (r) => added.has(r.olKey) || existingKeys.has(r.olKey);

  async function addResult(r, e) {
    if (isOnShelf(r)) return;
    if (!r.totalPages) {
      // No page count in the catalogue: finish it by hand.
      setForm({ title: r.title, author: r.author, totalPages: '', coverId: r.coverId, olKey: r.olKey });
      setMode('manual');
      return;
    }
    try {
      await onSubmit({ title: r.title, author: r.author, totalPages: r.totalPages, coverId: r.coverId, olKey: r.olKey });
      setAdded((s) => new Set(s).add(r.olKey));
      if (e) castSparkles(e.clientX, e.clientY, 26);
    } catch (err) {
      setSearchError(err.message);
    }
  }

  async function addAll(e) {
    const todo = results.filter((r) => r.totalPages && !isOnShelf(r));
    for (const r of todo) await addResult(r);
    if (e && todo.length) castSparkles(e.clientX, e.clientY, 60);
  }

  async function handleManual(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit({ ...form, totalPages: Number(form.totalPages) });
      castSparkles(window.innerWidth / 2, window.innerHeight / 2, 50);
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const field =
    'mt-1 w-full rounded-lg border border-amber-200/15 bg-black/30 px-3 py-2 text-sm text-paper placeholder:text-stone-600 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20';
  const addableCount = results.filter((r) => r.totalPages && !isOnShelf(r)).length;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={onClose} data-lenis-prevent>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-book-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-amber-300/20 bg-gradient-to-b from-[#1c1622] to-[#0e0c14] shadow-[0_0_80px_-20px_rgba(251,191,36,0.35)]"
      >
        <div className="flex items-start justify-between p-6 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/10 text-amber-300 ring-1 ring-amber-300/30">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h3 id="add-book-title" className="font-cinzel text-xl tracking-wide text-amber-100">Add books to the shelf</h3>
              <p className="text-xs text-stone-400">Summon them from Open Library, or write one in by hand.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-stone-500 hover:text-paper" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-6 flex rounded-full bg-black/30 p-1 ring-1 ring-amber-200/10" role="tablist">
          {[
            { id: 'library', label: 'Summon from the library', icon: Library },
            { id: 'manual', label: 'Write it in', icon: PenLine },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition ${
                mode === id ? 'bg-amber-400 font-medium text-ink-950' : 'text-stone-400 hover:text-paper'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {mode === 'library' ? (
          <div className="flex min-h-0 flex-1 flex-col p-6 pt-4">
            <label className="relative block">
              <span className="sr-only">Search Open Library</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Title, author or subject — e.g. “fantasy”, “Tolkien”, “Dracula”"
                className="w-full rounded-full border border-amber-200/15 bg-black/30 py-2.5 pl-9 pr-9 text-sm text-paper placeholder:text-stone-600 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-amber-300" />}
            </label>

            <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
              <span>
                {results.length ? `${results.length} books found` : query.trim().length < 2 ? 'Type at least 2 letters' : searching ? 'Searching…' : 'No books found'}
                {added.size > 0 && <span className="ml-2 text-amber-300">· {added.size} added</span>}
              </span>
              {addableCount > 1 && (
                <button onClick={addAll} className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1 font-medium text-amber-200 ring-1 ring-amber-300/30 hover:bg-amber-400/25">
                  <Plus className="h-3.5 w-3.5" /> Add all {addableCount}
                </button>
              )}
            </div>
            {searchError && <p className="mt-2 text-sm text-rose-300">{searchError}</p>}

            <ul className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 [scrollbar-color:rgba(251,191,36,0.3)_transparent] [scrollbar-width:thin]">
              {results.map((r) => {
                const onShelf = isOnShelf(r);
                return (
                  <li key={r.olKey} className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 p-2.5">
                    {r.coverId ? (
                      <img src={coverUrl(r.coverId, 'S')} alt="" loading="lazy" className="h-14 w-10 shrink-0 rounded-sm object-cover shadow-md" />
                    ) : (
                      <span className="flex h-14 w-10 shrink-0 items-center justify-center rounded-sm bg-gradient-to-b from-amber-900/60 to-black/60 text-[0.6rem] text-amber-200/60">no cover</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif text-[0.95rem] text-paper">{r.title}</p>
                      <p className="truncate text-xs text-stone-400">
                        {r.author}
                        {r.year ? ` · ${r.year}` : ''}
                        {r.totalPages ? ` · ${r.totalPages} pages` : ' · pages unknown'}
                      </p>
                    </div>
                    <button
                      onClick={(e) => addResult(r, e)}
                      disabled={onShelf}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        onShelf ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-400 text-ink-950 hover:bg-amber-300'
                      }`}
                    >
                      {onShelf ? <><Check className="h-3.5 w-3.5" /> On shelf</> : <><Plus className="h-3.5 w-3.5" /> {r.totalPages ? 'Add' : 'Add…'}</>}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[0.7rem] text-stone-600">
              Book data and covers from <a href="https://openlibrary.org" target="_blank" rel="noreferrer" className="underline hover:text-stone-400">Open Library</a>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleManual} className="p-6 pt-4">
            <div className="space-y-4">
              <label className="block text-xs font-medium uppercase tracking-wider text-stone-400">
                Title
                <input required autoFocus value={form.title} onChange={update('title')} placeholder="e.g. The Left Hand of Darkness" className={field} />
              </label>
              <label className="block text-xs font-medium uppercase tracking-wider text-stone-400">
                Author
                <input required value={form.author} onChange={update('author')} placeholder="e.g. Ursula K. Le Guin" className={field} />
              </label>
              <label className="block text-xs font-medium uppercase tracking-wider text-stone-400">
                Total pages
                <input required type="number" min="1" max="20000" value={form.totalPages} onChange={update('totalPages')} placeholder="304" className={field} />
              </label>
            </div>
            {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-stone-300 hover:bg-white/5">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-amber-300 disabled:opacity-60">
                {saving ? 'Adding…' : 'Place on the shelf'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
