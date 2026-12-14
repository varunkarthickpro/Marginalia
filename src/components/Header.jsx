import { useRef } from 'react';
import { BookMarked, RotateCcw, Users } from 'lucide-react';
import { useLenis } from 'lenis/react';

const TABS = [
  { id: 'room', label: 'Reading Room', icon: BookMarked },
  { id: 'lounges', label: 'Trope Lounges', icon: Users },
];

export default function Header({ tab, onTab, onReset, showReset }) {
  const barRef = useRef(null);
  // Thin amber line that fills as you scroll the page (driven by Lenis, no re-renders).
  useLenis(({ progress }) => {
    if (barRef.current) barRef.current.style.transform = `scaleX(${Number.isFinite(progress) ? progress : 0})`;
  });

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/55 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <a href="#top" className="font-serif text-2xl font-semibold tracking-tight text-paper">
          Marginalia<span className="text-amber-400">.</span>
        </a>

        <nav className="ml-auto flex rounded-full bg-ink-900/70 p-1 ring-1 ring-white/10" aria-label="Main">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition ${
                tab === id ? 'bg-amber-400 font-medium text-ink-950' : 'text-stone-400 hover:text-paper'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </nav>

        {showReset && (
          <button onClick={onReset} title="Reset demo data" className="rounded-full p-2 text-stone-500 hover:bg-ink-900 hover:text-paper" aria-label="Reset demo data">
            <RotateCcw className="h-4 w-4" />
          </button>
        )}
      </div>
      <div ref={barRef} className="h-px origin-left scale-x-0 bg-gradient-to-r from-amber-600 via-amber-300 to-amber-600" aria-hidden="true" />
    </header>
  );
}
