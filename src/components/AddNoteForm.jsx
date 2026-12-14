import { useState } from 'react';
import { Globe, Lock, NotebookPen } from 'lucide-react';
import { MOODS } from '../data/seed';
import { moodStyle } from '../lib/moods';
import { fmtPct } from '../lib/format';

const MAX = 280;

/** Compose a margin note, auto-anchored to the reader's current progress. */
export default function AddNoteForm({ progress, onSubmit }) {
  const [text, setText] = useState('');
  const [mood, setMood] = useState(MOODS[0]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'ok' | 'error', msg }
  const [saving, setSaving] = useState(false);

  const remaining = MAX - text.length;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const note = await onSubmit({ text, mood, visibility: isPrivate ? 'private' : 'public' });
      setText('');
      setStatus({
        type: 'ok',
        msg: isPrivate
          ? `Saved to your private journal at ${fmtPct(note.progress_pct)}.`
          : `Posted at ${fmtPct(note.progress_pct)} — readers will see it once they reach this point.`,
      });
    } catch (err) {
      setStatus({ type: 'error', msg: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-white/[0.06] bg-ink-950/50 p-5 sm:p-6" aria-labelledby="compose-heading">
      <div className="flex items-center justify-between">
        <h2 id="compose-heading" className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
          <NotebookPen className="h-4 w-4" /> Write in the margin
        </h2>
        <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-amber-300 ring-1 ring-amber-400/25">
          Anchored at {fmtPct(progress)}
        </span>
      </div>

      <label className="sr-only" htmlFor="note-text">Your note</label>
      <textarea
        id="note-text"
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX))}
        maxLength={MAX}
        rows={3}
        placeholder="What are you feeling right now? Keep it spoiler-free for anyone behind you…"
        className="mt-4 w-full resize-none rounded-xl border border-ink-700 bg-ink-950 px-3 py-2.5 font-serif text-[1.02rem] leading-relaxed text-paper placeholder:font-sans placeholder:text-sm placeholder:text-stone-600 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
      />
      <p className={`mt-1 text-right text-xs tabular-nums ${remaining < 20 ? 'text-amber-300' : 'text-stone-500'}`}>
        {remaining} characters left
      </p>

      <fieldset className="mt-3">
        <legend className="mb-2 text-xs text-stone-400">Mood</legend>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => {
            const { icon: Icon, chip } = moodStyle(m);
            const active = m === mood;
            return (
              <button
                type="button"
                key={m}
                onClick={() => setMood(m)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ring-1 transition ${
                  active ? chip : 'text-stone-400 ring-ink-700 hover:text-stone-200'
                }`}
              >
                <Icon className="h-3 w-3" /> {m}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {/* Public / Private journal toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={isPrivate}
          onClick={() => setIsPrivate((v) => !v)}
          className="flex items-center gap-2 text-sm text-stone-300"
        >
          <span className={`relative h-5 w-9 rounded-full transition ${isPrivate ? 'bg-stone-500' : 'bg-amber-400'}`}>
            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-ink-950 transition-all ${isPrivate ? 'left-0.5' : 'left-[18px]'}`} />
          </span>
          {isPrivate ? (
            <span className="inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5" /> Private journal</span>
          ) : (
            <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> Public</span>
          )}
        </button>
        <button
          disabled={!text.trim() || saving}
          className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-ink-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? 'Saving…' : isPrivate ? 'Save to journal' : 'Post note'}
        </button>
      </div>

      {status && (
        <p role="status" className={`mt-3 text-sm ${status.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>
          {status.msg}
        </p>
      )}
    </form>
  );
}
