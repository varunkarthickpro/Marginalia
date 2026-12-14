import { Lock, Sparkles } from 'lucide-react';
import { fmtPct } from '../lib/format';

/** Teaser that counts notes ahead of the reader — never shows their content. */
export default function LockedBanner({ lockedCount, nextUnlockAt, progress }) {
  if (lockedCount === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-200">
        <Sparkles className="h-4 w-4 shrink-0" />
        {progress >= 100
          ? 'You’ve finished — every margin note is unlocked.'
          : 'You’re all caught up — no community notes ahead of you yet.'}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-white/[0.08] bg-ink-950/60 backdrop-blur px-4 py-3 text-sm">
      <Lock className="h-4 w-4 shrink-0 text-stone-400" />
      <span className="text-stone-200">
        <strong className="font-semibold text-paper">{lockedCount} {lockedCount === 1 ? 'note' : 'notes'}</strong> locked ahead — keep reading to unlock!
      </span>
      {nextUnlockAt != null && (
        <span className="ml-auto rounded-full bg-ink-800 px-2.5 py-0.5 text-xs text-stone-400">
          next at {fmtPct(nextUnlockAt)}
        </span>
      )}
    </div>
  );
}
