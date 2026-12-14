import { BookMarked, RotateCcw, Users } from 'lucide-react';

const TABS = [
  { id: 'room', label: 'Bookshelf', icon: BookMarked },
  { id: 'lounges', label: 'Trope Lounges', icon: Users },
];

/** Small floating controls in the corner — the page itself belongs to the shelf. */
export default function Header({ tab, onTab, onReset, showReset }) {
  return (
    <div className="fixed right-4 top-4 z-40 flex items-center gap-1 rounded-full border border-amber-200/10 bg-black/40 p-1 backdrop-blur-md">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onTab(id)}
          aria-current={tab === id ? 'page' : undefined}
          title={label}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-cinzel text-[0.7rem] tracking-[0.15em] transition ${
            tab === id ? 'bg-amber-400 font-semibold text-ink-950' : 'text-amber-100/60 hover:text-amber-100'
          }`}
        >
          <Icon className="h-4 w-4" />
          <span className="hidden md:inline">{label.toUpperCase()}</span>
        </button>
      ))}
      {showReset && (
        <button onClick={onReset} title="Reset demo data" className="rounded-full p-2 text-amber-100/40 hover:text-amber-100" aria-label="Reset demo data">
          <RotateCcw className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
