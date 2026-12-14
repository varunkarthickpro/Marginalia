import { useState } from 'react';
import { Eye, Flag, Globe, Lock, TriangleAlert } from 'lucide-react';
import { avatarColor, fmtPct, timeAgo } from '../lib/format';
import { moodStyle } from '../lib/moods';
import SpotlightCard from './reactbits/SpotlightCard';

/**
 * One margin note. Notes flagged as spoilers by 2+ readers are blurred until
 * the viewer chooses to reveal them.
 */
export default function NoteCard({ note, isMine, isFresh, onFlag }) {
  const [revealed, setRevealed] = useState(false);
  const { icon: MoodIcon, chip } = moodStyle(note.mood);
  const hidden = note.isFlaggedSpoiler && !revealed;

  return (
    <SpotlightCard
      data-note-id={note.id}
      className="note-card !rounded-2xl !p-0"
      spotlightColor="#fbbf24"
      intensity={0.16}
      borderGlow={0.7}
      spotlightSize={280}
      style={{
        '--spotlight-card-surface': 'rgba(16,18,23,0.82)',
        '--spotlight-card-border': isFresh ? 'rgba(251,191,36,0.35)' : 'rgba(255,255,255,0.07)',
      }}
    >
    <article className="relative p-5 pl-6">
      {/* margin rule: amber when the note sits just behind you */}
      <span
        className={`absolute bottom-5 left-0 top-5 w-[3px] rounded-r-full ${isFresh ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.6)]' : 'bg-white/10'}`}
        aria-hidden="true"
      />
      <header className="flex flex-wrap items-center gap-2">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${avatarColor(note.username)}`} aria-hidden="true">
          {note.username[0]?.toUpperCase()}
        </span>
        <span className="text-sm font-medium text-paper">{isMine ? 'You' : note.username}</span>
        <span className="text-xs text-stone-500">· {timeAgo(note.createdAt)}</span>
        <span className="ml-auto inline-flex items-center rounded-full bg-amber-400/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-amber-300 ring-1 ring-amber-400/25">
          At {fmtPct(note.progress_pct)}
        </span>
      </header>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ring-1 ${chip}`}>
          <MoodIcon className="h-3 w-3" /> {note.mood}
        </span>
        {isMine && (
          <span className="inline-flex items-center gap-1 rounded-full bg-ink-800 px-2 py-0.5 text-xs text-stone-300 ring-1 ring-ink-700">
            {note.visibility === 'private' ? <><Lock className="h-3 w-3" /> Private journal</> : <><Globe className="h-3 w-3" /> Public</>}
          </span>
        )}
      </div>

      <div className="relative mt-3">
        <p className={`font-serif text-[1.05rem] leading-relaxed text-paper/90 transition ${hidden ? 'select-none blur-md' : ''}`} aria-hidden={hidden}>
          {note.text}
        </p>
        {hidden && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg bg-ink-900/40 text-center">
            <p className="flex items-center gap-1.5 text-sm font-medium text-rose-200">
              <TriangleAlert className="h-4 w-4" /> Flagged as a spoiler by {note.flagCount} readers
            </p>
            <button onClick={() => setRevealed(true)} className="inline-flex items-center gap-1 rounded-full bg-ink-800 px-3 py-1 text-xs text-stone-200 ring-1 ring-ink-600 hover:bg-ink-700">
              <Eye className="h-3.5 w-3.5" /> Reveal anyway
            </button>
          </div>
        )}
      </div>

      {!isMine && note.visibility === 'public' && (
        <footer className="mt-4 flex items-center justify-end">
          <button
            onClick={() => onFlag(note.id)}
            aria-pressed={!!note.flaggedByMe}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition ${
              note.flaggedByMe ? 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30' : 'text-stone-500 hover:bg-ink-800 hover:text-stone-300'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            {note.flaggedByMe ? 'Flagged' : 'Flag spoiler'}
            {note.flagCount > 0 && <span className="tabular-nums">· {note.flagCount}</span>}
          </button>
        </footer>
      )}
    </article>
    </SpotlightCard>
  );
}
