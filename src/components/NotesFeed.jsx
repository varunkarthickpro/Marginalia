import { useMemo, useRef, useState } from 'react';
import { Feather } from 'lucide-react';
import NoteCard from './NoteCard';
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'community', label: 'Community' },
  { id: 'mine', label: 'My notes' },
];

/** The time-capsule feed of unlocked notes, closest to your position first. */
export default function NotesFeed({ notes, userId, progress, onFlag, bookId }) {
  const [filter, setFilter] = useState('all');
  const listRef = useRef(null);
  const seen = useRef({ bookId: null, ids: new Set() });

  const shown = useMemo(() => {
    if (filter === 'community') return notes.filter((n) => n.userId !== userId);
    if (filter === 'mine') return notes.filter((n) => n.userId === userId);
    return notes;
  }, [notes, filter, userId]);

  // Cards that just appeared (unlocked by the slider, posted, or a new book) flip up like a page slip.
  const idsKey = shown.map((n) => n.id).join(',');
  useGSAP(
    () => {
      const prev = seen.current;
      const sameBook = prev.bookId === bookId;
      const fresh = gsap.utils
        .toArray('.note-card', listRef.current)
        .filter((el) => !sameBook || !prev.ids.has(el.dataset.noteId));
      seen.current = { bookId, ids: new Set(shown.map((n) => n.id)) };
      if (!fresh.length || prefersReducedMotion()) return;
      gsap.fromTo(
        fresh,
        { opacity: 0, y: 34, rotationX: -40, transformOrigin: '50% 0%', transformPerspective: 900 },
        {
          opacity: 1,
          y: 0,
          rotationX: 0,
          duration: 0.75,
          ease: 'power3.out',
          stagger: sameBook ? 0.08 : 0.05,
          clearProps: 'transform,opacity',
          overwrite: 'auto',
        },
      );
      if (sameBook) {
        gsap.fromTo(fresh, { boxShadow: '0 0 0 2px rgba(251,191,36,0.7)' }, { boxShadow: '0 0 0 0px rgba(251,191,36,0)', duration: 1.4, ease: 'power2.out', delay: 0.2 });
      }
    },
    { dependencies: [idsKey, bookId] },
  );

  return (
    <section aria-labelledby="feed-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="feed-heading" className="font-serif text-2xl text-paper">In the margins</h2>
        <div className="flex rounded-full bg-ink-950/60 p-1 ring-1 ring-white/10" role="tablist" aria-label="Filter notes">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filter === f.id ? 'bg-ink-700 text-paper' : 'text-stone-400 hover:text-paper'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-ink-950/30 p-10 text-center">
          <Feather className="mx-auto h-6 w-6 text-stone-600" />
          <p className="mt-3 font-serif text-lg text-stone-300">
            {filter === 'mine' ? 'You haven’t written anything in this book yet.' : 'No notes unlocked yet.'}
          </p>
          <p className="mt-1 text-sm text-stone-500">
            {filter === 'mine' ? 'Leave yourself a note in the margin.' : 'Move your progress forward to reveal what other readers felt.'}
          </p>
        </div>
      ) : (
        <div ref={listRef} className="space-y-4">
          {shown.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              isMine={note.userId === userId}
              // "Fresh" = written within 5% behind your current position.
              isFresh={note.userId !== userId && progress - note.progress_pct <= 5}
              onFlag={onFlag}
            />
          ))}
        </div>
      )}
    </section>
  );
}
