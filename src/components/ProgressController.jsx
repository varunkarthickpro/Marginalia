import { useEffect, useState } from 'react';
import { BookOpen, Check, Minus, Plus } from 'lucide-react';
import { fmtPct } from '../lib/format';

/** Positions a marker so it lines up with the centre of the 22px range thumb. */
const markerLeft = (pct) => `calc(11px + (100% - 22px) * ${pct / 100})`;

/**
 * The main control: a 0–100% slider plus a "Page X of Y" input.
 * Every change calls onChange(pct) and the feed re-gates instantly.
 *
 * Markers on the track: amber dots = unlocked notes, a dashed tick = the next
 * locked note (position only, never content).
 */
export default function ProgressController({ book, progress, onChange, unlockedMarks, nextUnlockAt }) {
  const currentPage = Math.round((progress / 100) * book.totalPages);
  const [pageText, setPageText] = useState(String(currentPage));
  const [editingPage, setEditingPage] = useState(false);

  // Keep the page box in sync with the slider unless the user is typing in it.
  useEffect(() => {
    if (!editingPage) setPageText(String(currentPage));
  }, [currentPage, editingPage]);

  function handlePageInput(e) {
    const raw = e.target.value;
    setPageText(raw);
    const page = parseInt(raw, 10);
    if (Number.isNaN(page)) return;
    const clamped = Math.min(book.totalPages, Math.max(0, page));
    onChange((clamped / book.totalPages) * 100);
  }

  const status = progress >= 100 ? 'Finished' : progress <= 0 ? 'Not started' : 'Reading';
  const nudge = (delta) => onChange(Math.min(100, Math.max(0, Math.round(progress) + delta)));

  return (
    <section aria-labelledby="progress-heading" className="rounded-2xl border border-white/[0.06] bg-ink-950/50 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="progress-heading" className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
            <BookOpen className="h-4 w-4" /> Your progress
          </h2>
          <p className="mt-1 truncate font-serif text-lg text-paper" title={book.title}>{book.title}</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
            progress >= 100 ? 'bg-amber-400/15 text-amber-300 ring-amber-400/30' : 'bg-ink-800 text-stone-300 ring-ink-700'
          }`}
        >
          {progress >= 100 && <Check className="h-3 w-3" />} {status}
        </span>
      </div>

      <p className="mt-4 font-serif text-6xl font-semibold tabular-nums leading-none text-amber-300" aria-live="polite">
        {fmtPct(progress)}
      </p>

      {/* Slider with note markers */}
      <div className="relative mt-6 pb-4">
        <input
          type="range"
          min="0"
          max="100"
          step="0.1"
          value={progress}
          onChange={(e) => onChange(Number(e.target.value))}
          className="progress-range relative z-10"
          style={{ '--fill': `${progress}%` }}
          aria-label="Reading progress percentage"
          aria-valuetext={`${fmtPct(progress)}, page ${currentPage} of ${book.totalPages}`}
        />
        <div className="pointer-events-none absolute inset-x-0 top-5 h-3" aria-hidden="true">
          {unlockedMarks.map((pct, i) => (
            <span key={`${pct}-${i}`} className="absolute h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-amber-400/80" style={{ left: markerLeft(pct) }} />
          ))}
          {nextUnlockAt != null && (
            <span className="absolute h-2.5 w-px -translate-x-1/2 bg-stone-400/70" style={{ left: markerLeft(nextUnlockAt) }} title={`Next note unlocks at ${fmtPct(nextUnlockAt)}`} />
          )}
        </div>
        <div className="absolute inset-x-0 -bottom-1 flex justify-between text-[0.65rem] text-stone-500">
          <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
        </div>
      </div>

      {/* Page input + nudges */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-stone-300">
          Page
          <input
            type="number"
            inputMode="numeric"
            min="0"
            max={book.totalPages}
            value={pageText}
            onFocus={() => setEditingPage(true)}
            onBlur={() => setEditingPage(false)}
            onChange={handlePageInput}
            className="w-20 rounded-lg border border-ink-700 bg-ink-950 px-2 py-1.5 text-center tabular-nums text-paper focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            aria-label={`Current page out of ${book.totalPages}`}
          />
          <span className="text-stone-500">of {book.totalPages}</span>
        </label>
        <div className="flex items-center gap-1">
          <button onClick={() => nudge(-1)} className="rounded-lg border border-ink-700 p-1.5 text-stone-300 hover:border-ink-600 hover:bg-ink-800" aria-label="Back 1%">
            <Minus className="h-4 w-4" />
          </button>
          <button onClick={() => nudge(1)} className="rounded-lg border border-ink-700 p-1.5 text-stone-300 hover:border-ink-600 hover:bg-ink-800" aria-label="Forward 1%">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
