import { useMemo, useState } from 'react';
import { Library, Plus, Search, X } from 'lucide-react';
import BookCover from './BookCover';
import AddBookModal from './AddBookModal';
import { fmtPct } from '../lib/format';

/** Horizontal shelf of books with a search filter and an "Add book" tile. */
export default function BookShelf({ books, selectedId, progressByBook, onSelect, onAddBook }) {
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
  }, [books, query]);

  return (
    <section aria-labelledby="shelf-heading" className="pt-8">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="shelf-heading" className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
            <Library className="h-4 w-4" /> Your shelf
          </h2>
          <p className="mt-1 font-serif text-2xl text-paper">What are you reading?</p>
        </div>
        <label className="relative block w-full sm:w-72">
          <span className="sr-only">Search books</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or author…"
            className="w-full rounded-lg border border-ink-700 bg-ink-900 py-2 pl-9 pr-9 text-sm text-paper placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-stone-500 hover:text-paper" aria-label="Clear search">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </div>

      <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
        {filtered.map((book) => {
          const active = book.id === selectedId;
          const pct = progressByBook[book.id] ?? 0;
          return (
            <button
              key={book.id}
              onClick={() => onSelect(book.id)}
              aria-pressed={active}
              className={`group w-36 shrink-0 rounded-xl p-2 text-left transition ${
                active ? 'bg-ink-850 ring-2 ring-amber-400/70' : 'ring-1 ring-transparent hover:bg-ink-900 hover:ring-ink-700'
              }`}
            >
              <BookCover book={book} />
              <p className="mt-2 truncate text-sm font-medium text-paper">{book.title}</p>
              <p className="truncate text-xs text-stone-400">{book.author}</p>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink-700">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-[0.65rem] tabular-nums text-stone-400">{fmtPct(pct)}</span>
              </div>
              <p className="mt-1 text-[0.65rem] text-stone-500">{book.totalPages} pages</p>
            </button>
          );
        })}

        {filtered.length === 0 && (
          <div className="flex w-60 shrink-0 items-center rounded-xl border border-dashed border-ink-700 p-4 text-sm text-stone-400">
            No books match “{query}”. Add it to your shelf →
          </div>
        )}

        <button
          onClick={() => setAdding(true)}
          className="flex w-36 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink-600 p-2 text-stone-400 transition hover:border-amber-400/60 hover:text-amber-300"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-800">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-sm font-medium">Add a book</span>
        </button>
      </div>

      {adding && (
        <AddBookModal
          initialTitle={filtered.length === 0 ? query : ''}
          onClose={() => setAdding(false)}
          onSubmit={async (data) => {
            await onAddBook(data);
            setQuery('');
            setAdding(false);
          }}
        />
      )}
    </section>
  );
}
