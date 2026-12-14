import { useEffect, useState } from 'react';
import { LockOpen } from 'lucide-react';

/** Brief amber toast when moving the slider unlocks new notes. */
export default function UnlockToast({ event }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Only show for fresh events (ignore a stale one when the view remounts).
    if (!event || Date.now() - event.key > 1000) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(t);
  }, [event?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!event || !visible) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[65] flex justify-center px-4" role="status" aria-live="polite">
      <div key={event.key} className="animate-rise animate-glow flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-ink-950 shadow-xl shadow-black/40">
        <LockOpen className="h-4 w-4" />
        {event.count} new {event.count === 1 ? 'note' : 'notes'} unlocked
      </div>
    </div>
  );
}
