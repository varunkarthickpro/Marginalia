import { BookMarked, RotateCcw, Users } from 'lucide-react';

const TABS = [
  { id: 'room', label: 'Reading Room', icon: BookMarked },
  { id: 'lounges', label: 'Trope Lounges', icon: Users },
];

export default function Header({ tab, onTab, onReset, showReset }) {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-800 bg-ink-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-2xl font-semibold tracking-tight text-paper">
            Marginalia<span className="text-amber-400">.</span>
          </span>
          <span className="hidden text-xs text-stone-500 md:inline">spoiler-free reading companion</span>
        </div>

        <nav className="ml-auto flex rounded-lg bg-ink-900 p-1 ring-1 ring-ink-800" aria-label="Main">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition ${
                tab === id ? 'bg-ink-700 text-paper' : 'text-stone-400 hover:text-paper'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </nav>

        {showReset && (
          <button
            onClick={onReset}
            title="Reset demo data"
            className="rounded-lg p-2 text-stone-500 hover:bg-ink-900 hover:text-paper"
            aria-label="Reset demo data"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        )}
      </div>
    </header>
  );
}
