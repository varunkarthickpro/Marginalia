/**
 * Typographic cover placeholder — no image assets needed.
 * Colour comes from the book's coverHue, or is derived from the title.
 */
const PALETTES = {
  amber: 'from-amber-700/80 via-amber-900/70 to-ink-900',
  rose: 'from-rose-800/80 via-rose-950/70 to-ink-900',
  teal: 'from-teal-700/80 via-teal-950/70 to-ink-900',
  violet: 'from-violet-800/80 via-violet-950/70 to-ink-900',
  sky: 'from-sky-800/80 via-sky-950/70 to-ink-900',
  emerald: 'from-emerald-800/80 via-emerald-950/70 to-ink-900',
};
const KEYS = Object.keys(PALETTES);

function paletteFor(book) {
  if (book.coverHue && PALETTES[book.coverHue]) return PALETTES[book.coverHue];
  let h = 0;
  for (const ch of book.title) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return PALETTES[KEYS[h % KEYS.length]];
}

export default function BookCover({ book, size = 'md' }) {
  const dims = size === 'sm' ? 'w-10 h-14 p-1' : 'w-full aspect-[2/3] p-3';
  return (
    <div
      className={`relative ${dims} shrink-0 overflow-hidden rounded-md bg-gradient-to-br ${paletteFor(book)} ring-1 ring-white/10 shadow-lg shadow-black/40`}
      aria-hidden="true"
    >
      {/* spine highlight */}
      <div className="absolute inset-y-0 left-0 w-1.5 bg-white/10" />
      {size !== 'sm' && (
        <div className="flex h-full flex-col justify-between pl-1.5">
          <p className="font-serif text-[0.95rem] font-semibold leading-tight text-paper line-clamp-4">{book.title}</p>
          <div>
            <div className="mb-1.5 h-px w-8 bg-amber-300/60" />
            <p className="text-[0.65rem] uppercase tracking-widest text-paper/70 line-clamp-2">{book.author}</p>
          </div>
        </div>
      )}
    </div>
  );
}
