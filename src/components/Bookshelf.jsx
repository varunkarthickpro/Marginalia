import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import AddBookModal from './AddBookModal';
import { fmtPct } from '../lib/format';
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion';
import { castSparkles } from '../lib/sparkles';

/* Leather spine palettes: [shadow edge, base, highlight] */
export const SPINES = {
  amber: ['#2a1806', '#6e3f0f', '#a8691b'],
  rose: ['#2a0a12', '#6b1a2c', '#9c3049'],
  teal: ['#06201e', '#0f4a45', '#1f7a70'],
  violet: ['#170c2c', '#3d2470', '#5f3fa3'],
  sky: ['#081a2a', '#14406b', '#2a659b'],
  emerald: ['#06200f', '#11502c', '#237a47'],
  oxblood: ['#1f0807', '#561a14', '#84301f'],
  slate: ['#121418', '#2c323d', '#4b5466'],
};
const SPINE_KEYS = Object.keys(SPINES);
const ROW = 450; // px of book space per shelf
const PLANK = 34; // px of wood under each row

const hash = (s) => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};

/** Leather colours for a book (from its coverHue, else derived from the title). */
export function bookPalette(book) {
  return SPINES[book.coverHue] ?? SPINES[SPINE_KEYS[hash(book.title) % SPINE_KEYS.length]];
}

function spineStyle(book) {
  const h = hash(book.title);
  const [edge, base, light] = bookPalette(book);
  return {
    width: Math.min(142, Math.max(76, Math.round(book.totalPages / 3.65))),
    height: 345 + (h % 5) * 21,
    background: `linear-gradient(90deg, ${edge} 0%, ${base} 14%, ${light} 46%, ${base} 80%, ${edge} 100%)`,
  };
}

/**
 * A tall gothic bookcase. Every book is a spine; as many shelves as needed.
 * Clicking a spine hands its on-screen position to the MagicBook, which flies out from there.
 */
export default function Bookshelf({ books, progressByBook, openId, onOpen, onAddBook }) {
  const [adding, setAdding] = useState(false);
  const caseRef = useRef(null);

  // Books drop onto their shelves, row by row, when the case first scrolls into view.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from('.spine-in', {
        y: -90,
        opacity: 0,
        rotation: () => gsap.utils.random(-10, 10),
        duration: 0.8,
        ease: 'bounce.out',
        stagger: { each: 0.035, from: 'start' },
        scrollTrigger: { trigger: caseRef.current, start: 'top 85%', once: true },
      });
    },
    { scope: caseRef },
  );

  function open(book, e) {
    const body = e.currentTarget.querySelector('.spine-body');
    const rect = body.getBoundingClientRect();
    castSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 40, { spread: 3.5, up: 1.4 });
    onOpen(book.id, { left: rect.left, top: rect.top, width: rect.width, height: rect.height });
  }

  const existingKeys = new Set(books.map((b) => b.olKey).filter(Boolean));

  return (
    <section aria-label="Your bookshelf" className="relative mx-auto mt-10 w-full max-w-[1900px] pb-28">
      {/* Outer wooden frame with a gothic arch */}
      <div
        ref={caseRef}
        className="relative bg-gradient-to-b from-[#5a3a20] via-[#3c2512] to-[#24150a] p-3 shadow-[0_50px_120px_-30px_rgba(0,0,0,0.95),0_0_80px_-30px_rgba(251,191,36,0.25)] sm:p-4"
        style={{ borderRadius: '50% 50% 22px 22px / 150px 150px 22px 22px' }}
      >
        {/* gilt inlay line */}
        <div
          className="pointer-events-none absolute inset-2 border border-amber-300/25 sm:inset-2.5"
          style={{ borderRadius: '50% 50% 16px 16px / 144px 144px 16px 16px' }}
          aria-hidden="true"
        />
        {/* Back panel */}
        <div
          className="relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#2a1d14_0%,#120c08_60%,#0b0705_100%)] px-4 pt-44 shadow-[inset_0_30px_80px_rgba(0,0,0,0.9)] sm:px-12"
          style={{ borderRadius: '50% 50% 14px 14px / 140px 140px 14px 14px' }}
        >
          {/* rose window in the arch */}
          <div className="pointer-events-none absolute left-1/2 top-6 h-28 w-28 -translate-x-1/2 rounded-full border border-amber-300/20 bg-[radial-gradient(circle,rgba(251,191,36,0.18),transparent_70%)]" aria-hidden="true">
            <div className="absolute inset-3 rounded-full border border-amber-300/15" />
            <div className="absolute inset-[38%] rounded-full bg-amber-300/30 blur-[2px]" />
          </div>

          {/* Shelves: each row of books sits on a plank painted by the repeating background */}
          <div
            className="relative -mx-8 flex flex-wrap items-end justify-center gap-x-3 px-8 sm:gap-x-4"
            role="list"
            style={{
              rowGap: PLANK,
              paddingBottom: PLANK,
              backgroundImage: `linear-gradient(to bottom, transparent 0, transparent ${ROW}px, #7a5030 ${ROW}px, #5b3a20 ${ROW + 6}px, #3a2312 ${ROW + 16}px, #1d1108 ${ROW + PLANK}px)`,
              backgroundSize: `100% ${ROW + PLANK}px`,
            }}
          >
            {books.map((book) => {
              const pct = progressByBook[book.id] ?? 0;
              const style = spineStyle(book);
              const isOpen = book.id === openId;
              return (
                <div key={book.id} role="listitem" className="spine-in flex shrink-0 items-end" style={{ height: ROW }}>
                  <button
                    onClick={(e) => open(book, e)}
                    aria-label={`Open ${book.title} by ${book.author}, ${fmtPct(pct)} read`}
                    className={`group relative block focus:outline-none ${isOpen ? 'invisible' : ''}`}
                    style={{ width: style.width }}
                  >
                    {/* Hover card */}
                    <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-3 w-60 -translate-x-1/2 translate-y-2 rounded-xl border border-amber-300/20 bg-[#120d0a]/95 p-3 text-left opacity-0 shadow-2xl transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                      <span className="block font-serif text-lg leading-snug text-amber-50">{book.title}</span>
                      <span className="block text-sm text-stone-400">{book.author}</span>
                      <span className="mt-2 flex items-center justify-between text-[0.7rem] text-stone-500">
                        <span>{book.totalPages} pages</span>
                        <span className="font-semibold text-amber-300">{fmtPct(pct)}</span>
                      </span>
                      <span className="mt-1 block font-cinzel text-[0.6rem] uppercase tracking-[0.25em] text-amber-200/50">Click to open</span>
                    </span>

                    {pct > 0 && (
                      <span
                        className="absolute -top-6 right-3 h-12 w-3 bg-gradient-to-b from-amber-300 to-amber-700 [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]"
                        aria-hidden="true"
                      />
                    )}

                    <span
                      className="spine-body relative z-10 flex flex-col items-center justify-between rounded-[4px] py-4 transition duration-300 ease-out group-hover:-translate-y-3 group-hover:shadow-[0_0_28px_rgba(251,191,36,0.45)] group-focus-visible:-translate-y-3 group-focus-visible:ring-2 group-focus-visible:ring-amber-300"
                      style={{
                        height: style.height,
                        background: style.background,
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.07), 6px 0 14px -4px rgba(0,0,0,0.75)',
                      }}
                    >
                      <span className="w-full space-y-1.5 px-2" aria-hidden="true">
                        <span className="block h-[3px] bg-amber-200/55" />
                        <span className="block h-px bg-amber-200/30" />
                      </span>
                      <span className="line-clamp-2 max-h-[74%] rotate-180 px-1.5 text-center font-serif text-[1.5rem] leading-tight sm:text-[1.65rem] tracking-wide text-amber-50/95 [text-shadow:0_1px_2px_rgba(0,0,0,0.7)] [writing-mode:vertical-rl]">
                        {book.title}
                      </span>
                      <span className="flex w-full flex-col items-center gap-1.5 px-2" aria-hidden="true">
                        <span className="font-cinzel text-base font-bold tracking-widest text-amber-100/75">
                          {book.author.split(/[\s&]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3)}
                        </span>
                        <span className="block h-px w-full bg-amber-200/30" />
                        <span className="block h-[3px] w-full bg-amber-200/55" />
                      </span>
                      <span className="absolute bottom-0 left-0 w-1 rounded-full bg-amber-300/90 shadow-[0_0_8px_rgba(251,191,36,0.7)]" style={{ height: `${pct}%` }} aria-hidden="true" />
                    </span>
                  </button>
                </div>
              );
            })}

            {/* Add-books slot */}
            <div role="listitem" className="spine-in flex shrink-0 items-end" style={{ height: ROW }}>
              <button
                onClick={() => setAdding(true)}
                className="flex h-[380px] w-24 flex-col items-center justify-center gap-3 rounded-[3px] border border-dashed border-amber-200/25 text-amber-200/50 transition hover:-translate-y-3 hover:border-amber-300/70 hover:text-amber-200 hover:shadow-[0_0_28px_rgba(251,191,36,0.35)]"
                aria-label="Add books to the shelf"
              >
                <Plus className="h-5 w-5" />
                <span className="rotate-180 font-cinzel text-sm tracking-[0.3em] [writing-mode:vertical-rl]">ADD BOOKS</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {adding && <AddBookModal existingKeys={existingKeys} onClose={() => setAdding(false)} onSubmit={onAddBook} />}
    </section>
  );
}
