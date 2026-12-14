import { useMemo, useRef, useState } from 'react';
import { ArrowDown, Plus, Search, X } from 'lucide-react';
import { useLenis } from 'lenis/react';
import AddBookModal from './AddBookModal';
import SplitText from './reactbits/SplitText';
import { fmtPct } from '../lib/format';
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion';

/* Leather-ish spine palettes: [shadow edge, base, highlight] */
const SPINES = {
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

const hash = (s) => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};

/** Deterministic spine look: width from page count, height & colour from the title. */
function spineStyle(book) {
  const h = hash(book.title);
  const [edge, base, light] = SPINES[book.coverHue] ?? SPINES[SPINE_KEYS[h % SPINE_KEYS.length]];
  return {
    width: Math.min(104, Math.max(62, Math.round(book.totalPages / 4.6))),
    height: 232 + (h % 5) * 14,
    background: `linear-gradient(90deg, ${edge} 0%, ${base} 14%, ${light} 46%, ${base} 80%, ${edge} 100%)`,
  };
}

/**
 * The shelf: books stand as spines on a wooden plank. Hover lifts a spine,
 * clicking pulls it out (GSAP) and glides the page down to its margins (Lenis).
 */
export default function Bookshelf({ books, selectedId, progressByBook, onSelect, onAddBook }) {
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const shelfRef = useRef(null);
  const lenis = useLenis();

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return new Set(
      books.filter((b) => !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)).map((b) => b.id),
    );
  }, [books, query]);
  const selected = books.find((b) => b.id === selectedId);

  // Books drop onto the shelf one by one when it scrolls into view.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from('.spine-in', {
        y: -120,
        opacity: 0,
        rotation: () => gsap.utils.random(-8, 8),
        duration: 0.9,
        ease: 'bounce.out',
        stagger: 0.08,
        scrollTrigger: { trigger: shelfRef.current, start: 'top 85%', once: true },
      });
    },
    { scope: shelfRef },
  );

  // Pull the selected book out of the row; push the others back in.
  useGSAP(
    () => {
      const reduce = prefersReducedMotion();
      gsap.to('.spine-pull', { y: 0, scale: 1, duration: reduce ? 0 : 0.45, ease: 'power3.out', overwrite: 'auto' });
      if (selectedId) {
        gsap.to(`.spine-pull[data-id="${selectedId}"]`, {
          y: -26,
          scale: 1.04,
          duration: reduce ? 0 : 0.7,
          ease: 'back.out(2.2)',
          overwrite: 'auto',
        });
      }
    },
    { scope: shelfRef, dependencies: [selectedId, books.length] },
  );

  const goToMargins = () => lenis?.scrollTo('#margins', { offset: -88, duration: 1.4 });

  function pick(id) {
    onSelect(id);
    // Let the pull-out animation start, then glide down to that book's margins.
    setTimeout(goToMargins, 380);
  }

  return (
    <section aria-labelledby="shelf-heading" className="pt-12">
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/80">Your shelf</p>
          <SplitText
            tag="h1"
            text="Pull a book from the shelf."
            className="mt-2 font-serif text-4xl font-semibold leading-tight text-paper sm:text-5xl"
            textAlign="left"
            splitType="words"
            effect="blur"
            delay={70}
            duration={1}
            trigger="load"
            hoverEffect="lift"
          />
          <p id="shelf-heading" className="mt-3 max-w-md text-sm text-stone-400">
            Open any book to read its margins — every note up to where you are, nothing further.
          </p>
        </div>
        <label className="relative block w-full sm:w-72">
          <span className="sr-only">Search the shelf</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-stone-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or author…"
            className="w-full rounded-full border border-white/10 bg-ink-950/60 py-2.5 pl-9 pr-9 text-sm text-paper backdrop-blur placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-500 hover:text-paper" aria-label="Clear search">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </div>

      {/* ── The bookcase ─────────────────────────────────────────── */}
      <div ref={shelfRef} className="relative rounded-[28px] border border-white/[0.06] bg-gradient-to-b from-ink-900/70 to-ink-950/80 px-4 pt-2 shadow-[inset_0_30px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur-md sm:px-8" data-shelf>
        {/* warm lamp glow on the back panel */}
        <div className="pointer-events-none absolute inset-x-10 top-0 h-40 rounded-full bg-amber-500/10 blur-3xl" aria-hidden="true" />

        <div className="relative flex items-end gap-1.5 overflow-x-auto overflow-y-visible px-2 pb-0 pt-28 [scrollbar-width:none] sm:gap-2.5 md:justify-center" role="list">
          <div className="mr-3 shrink-0 self-end" aria-hidden="true">
            <div className="h-28 w-3 rounded-t-sm bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700 shadow-[0_0_20px_rgba(251,191,36,0.25)]" />
          </div>
          {books.map((book) => {
            const pct = progressByBook[book.id] ?? 0;
            const style = spineStyle(book);
            const active = book.id === selectedId;
            const dimmed = !matches.has(book.id);
            return (
              <div key={book.id} role="listitem" className="spine-in shrink-0">
                <button
                  data-id={book.id}
                  onClick={() => pick(book.id)}
                  aria-pressed={active}
                  aria-label={`${book.title} by ${book.author}, ${fmtPct(pct)} read. Open its margins.`}
                  className={`spine-pull group relative block origin-bottom transition-opacity duration-300 focus:outline-none ${dimmed ? 'opacity-20' : ''}`}
                  style={{ width: style.width }}
                >
                  {/* Hover card */}
                  <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-3 w-48 -translate-x-1/2 translate-y-2 rounded-xl border border-white/10 bg-ink-950/95 p-3 text-left opacity-0 shadow-2xl transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                    <span className="block font-serif text-sm text-paper">{book.title}</span>
                    <span className="block text-xs text-stone-400">{book.author}</span>
                    <span className="mt-2 flex items-center justify-between text-[0.7rem] text-stone-500">
                      <span>{book.totalPages} pages</span>
                      <span className="font-semibold text-amber-300">{fmtPct(pct)}</span>
                    </span>
                  </span>

                  {/* Bookmark ribbon peeking out when you've started */}
                  {pct > 0 && (
                    <span
                      className="absolute -top-5 right-2 z-0 h-10 w-2.5 bg-gradient-to-b from-amber-300 to-amber-600 [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]"
                      aria-hidden="true"
                    />
                  )}

                  <span
                    className={`spine-body relative z-10 flex flex-col items-center justify-between rounded-[3px] py-3 transition-transform duration-300 ease-out group-hover:-translate-y-2 group-hover:-rotate-1 ${
                      active ? 'ring-2 ring-amber-300/80 ring-offset-2 ring-offset-ink-950' : ''
                    }`}
                    style={{
                      height: style.height,
                      background: style.background,
                      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.07), 6px 0 14px -4px rgba(0,0,0,0.7)',
                    }}
                  >
                    <span className="w-full space-y-1 px-1.5" aria-hidden="true">
                      <span className="block h-[2px] bg-amber-200/50" />
                      <span className="block h-px bg-amber-200/30" />
                    </span>
                    <span className="line-clamp-2 max-h-[70%] rotate-180 px-1 text-center font-serif text-base font-semibold leading-tight tracking-wide text-paper/95 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)] [writing-mode:vertical-rl]">
                      {book.title}
                    </span>
                    <span className="flex w-full flex-col items-center gap-1 px-1.5" aria-hidden="true">
                      <span className="text-[0.7rem] font-bold uppercase tracking-widest text-amber-100/70">
                        {book.author.split(' ').map((w) => w[0]).join('').slice(0, 3)}
                      </span>
                      <span className="block h-px w-full bg-amber-200/30" />
                      <span className="block h-[2px] w-full bg-amber-200/50" />
                    </span>
                    {/* reading progress, as a gilt line climbing the spine */}
                    <span className="absolute bottom-0 left-0 w-[3px] rounded-full bg-amber-300/90 shadow-[0_0_8px_rgba(251,191,36,0.7)]" style={{ height: `${pct}%` }} aria-hidden="true" />
                  </span>
                </button>
              </div>
            );
          })}

          {/* Add-a-book slot */}
          <div role="listitem" className="spine-in shrink-0">
            <button
              onClick={() => setAdding(true)}
              className="group flex h-[240px] w-16 flex-col items-center justify-center gap-3 rounded-[3px] border border-dashed border-white/15 text-stone-500 transition hover:-translate-y-2 hover:border-amber-400/60 hover:text-amber-300"
              aria-label="Add a book to the shelf"
            >
              <Plus className="h-5 w-5" />
              <span className="rotate-180 text-xs font-medium tracking-widest [writing-mode:vertical-rl]">ADD A BOOK</span>
            </button>
          </div>

          {/* Bookend */}
          <div className="ml-3 shrink-0 self-end" aria-hidden="true">
            <div className="h-28 w-3 rounded-t-sm bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700 shadow-[0_0_20px_rgba(251,191,36,0.25)]" />
          </div>
        </div>

        {/* The plank */}
        <div className="relative -mx-4 sm:-mx-8" aria-hidden="true">
          <div className="h-4 bg-gradient-to-b from-[#6b4526] to-[#4a2d17] shadow-[0_1px_0_rgba(255,220,170,0.25)_inset]" />
          <div className="h-3 rounded-b-[28px] bg-gradient-to-b from-[#3a2312] to-[#22140a] shadow-[0_24px_40px_-12px_rgba(0,0,0,0.9)]" />
        </div>
      </div>

      {/* Now reading strip */}
      {selected && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-ink-950/50 px-5 py-3 backdrop-blur">
          <p className="text-sm text-stone-300">
            <span className="text-stone-500">Off the shelf:</span>{' '}
            <span className="font-serif text-base text-paper">{selected.title}</span>{' '}
            <span className="text-stone-500">· {selected.author} · {fmtPct(progressByBook[selected.id] ?? 0)} read</span>
          </p>
          <button onClick={goToMargins} className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-1.5 text-sm font-semibold text-ink-950 transition hover:bg-amber-300">
            Read the margins <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      )}

      {adding && (
        <AddBookModal
          initialTitle={matches.size === 0 ? query : ''}
          onClose={() => setAdding(false)}
          onSubmit={async (data) => {
            await onAddBook(data);
            setQuery('');
            setAdding(false);
            setTimeout(goToMargins, 500);
          }}
        />
      )}
    </section>
  );
}
