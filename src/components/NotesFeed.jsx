import { useMemo, useState } from 'react';
import { Feather } from 'lucide-react';
import NoteCard from './NoteCard';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'community', label: 'Community' },
  { id: 'mine', label: 'My notes' },
];

/** The time-capsule feed of unlocked notes, closest to your position first. */
export default function NotesFeed({ notes, userId, progress, onFlag }) {
  const [filter, setFilter] = useState('all');

  const shown = useMemo(() => {
    if (filter === 'community') return notes.filter((n) => n.userId !== userId);
    if (filter === 'mine') return notes.filter((n) => n.userId === userId);
    return notes;
  }, [notes, filter, userId]);

  return (
    <section aria-labelledby="feed-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="feed-heading" className="font-serif text-2xl text-paper">Margin notes</h2>
        <div className="flex rounded-lg bg-ink-900 p-1 ring-1 ring-ink-700" role="tablist" aria-label="Filter notes">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                filter === f.id ? 'bg-ink-700 text-paper' : 'text-stone-400 hover:text-paper'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink-700 p-10 text-center">
          <Feather className="mx-auto h-6 w-6 text-stone-600" />
          <p className="mt-3 font-serif text-lg text-stone-300">
            {filter === 'mine' ? 'You haven’t written anything in this book yet.' : 'No notes unlocked yet.'}
          </p>
          <p className="mt-1 text-sm text-stone-500">
            {filter === 'mine' ? 'Leave yourself a note in the margin.' : 'Move your progress forward to reveal what other readers felt.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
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
