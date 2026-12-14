import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Telescope, Users } from 'lucide-react';
import { api } from '../api';
import { TROPES } from '../data/seed';
import { avatarColor, fmtPct, timeAgo } from '../lib/format';
import BookCover from './BookCover';
import SpotlightCard from './reactbits/SpotlightCard';
import SplitText from './reactbits/SplitText';
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion';

/**
 * Micro-Trope Lounges: filter active readers by niche vibes and see what
 * they're reading and how far along they are. No note content is shown here,
 * so the lounge can never leak spoilers.
 */
export default function TropeLounges({ selectedBook, myProgress, refreshKey }) {
  const [readers, setReaders] = useState([]);
  const [myTropes, setMyTropes] = useState([]);
  const [active, setActive] = useState('all');
  const [sort, setSort] = useState('recent');
  const gridRef = useRef(null);

  const load = useCallback(async () => {
    const [rows, prefs] = await Promise.all([api.listReaders(), api.getPrefs()]);
    setReaders(rows);
    setMyTropes(prefs.myTropes ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const counts = useMemo(() => {
    const c = Object.fromEntries(TROPES.map((t) => [t, 0]));
    readers.forEach((r) => r.tropes.forEach((t) => { if (t in c) c[t] += 1; }));
    return c;
  }, [readers]);

  const shown = useMemo(() => {
    const list = active === 'all' ? readers : readers.filter((r) => r.tropes.includes(active));
    return [...list].sort((a, b) =>
      sort === 'progress' ? b.progress - a.progress : new Date(b.updatedAt) - new Date(a.updatedAt),
    );
  }, [readers, active, sort]);

  // Re-deal the reader cards whenever the lounge or sort changes; bars fill to each reader's %.
  const dealKey = `${active}|${sort}|${shown.length}`;
  useGSAP(
    () => {
      if (prefersReducedMotion() || !shown.length) return;
      gsap.from('.reader-card', { y: 40, opacity: 0, rotation: () => gsap.utils.random(-3, 3), duration: 0.7, ease: 'power3.out', stagger: 0.06, clearProps: 'transform,opacity' });
      gsap.from('.reader-bar', { scaleX: 0, transformOrigin: 'left center', duration: 1.1, ease: 'power2.out', stagger: 0.06, delay: 0.2 });
    },
    { scope: gridRef, dependencies: [dealKey] },
  );

  async function toggleJoin(trope) {
    const next = myTropes.includes(trope) ? myTropes.filter((t) => t !== trope) : [...myTropes, trope];
    await api.updatePrefs({ myTropes: next });
    load();
  }

  const joined = active !== 'all' && myTropes.includes(active);

  return (
    <div className="mx-auto max-w-6xl pb-24 pt-10">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 font-cinzel text-sm font-semibold uppercase tracking-[0.3em] text-amber-300">
          <Users className="h-4 w-4" /> Micro-Trope Lounges
        </h2>
        <SplitText
          tag="h1"
          text="Find readers who share your vibe."
          className="font-cinzel text-4xl font-semibold leading-tight text-amber-50 sm:text-5xl"
          textAlign="left"
          splitType="words"
          effect="blur"
          delay={70}
          trigger="load"
          hoverEffect="lift"
        />
        <p className="mt-1 text-lg text-stone-200">See what people in your niche are reading right now — and how far along they are. No spoilers, just company.</p>
      </div>

      {/* Trope chips */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter by trope">
        <TropeChip label="All lounges" count={readers.length} active={active === 'all'} onClick={() => setActive('all')} />
        {TROPES.map((t) => (
          <TropeChip key={t} label={t} count={counts[t]} active={active === t} joined={myTropes.includes(t)} onClick={() => setActive(t)} />
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/15 bg-black/60 px-5 py-4">
        <p className="text-base text-stone-100">
          {active === 'all' ? (
            <>Showing <strong className="text-paper">{shown.length}</strong> active readers across all lounges.</>
          ) : (
            <><strong className="text-paper">{shown.length}</strong> {shown.length === 1 ? 'reader' : 'readers'} in <span className="text-amber-300">{active}</span></>
          )}
        </p>
        <div className="flex items-center gap-2">
          <label className="text-sm text-stone-200">
            Sort{' '}
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="ml-1 rounded-md border border-amber-200/20 bg-black px-2 py-1.5 text-sm text-paper focus:outline-none">
              <option value="recent">Recently active</option>
              <option value="progress">Furthest along</option>
            </select>
          </label>
          {active !== 'all' && (
            <button
              onClick={() => toggleJoin(active)}
              className={`inline-flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                joined ? 'bg-ink-700 text-paper hover:bg-ink-600' : 'bg-amber-400 text-ink-950 hover:bg-amber-300'
              }`}
            >
              {joined ? <><Check className="h-3.5 w-3.5" /> Joined</> : <><Plus className="h-3.5 w-3.5" /> Join lounge</>}
            </button>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-ink-700 p-10 text-center">
          <Telescope className="mx-auto h-6 w-6 text-stone-600" />
          <p className="mt-3 font-serif text-lg text-stone-300">This lounge is quiet right now.</p>
          <p className="mt-1 text-sm text-stone-500">Join it and you’ll be the first reader here.</p>
        </div>
      ) : (
        <div ref={gridRef} className="mt-6 grid gap-5 md:grid-cols-2">
          {shown.map((r) => (
            <ReaderCard key={r.id} reader={r} selectedBook={selectedBook} myProgress={myProgress} />
          ))}
        </div>
      )}
    </div>
  );
}

function TropeChip({ label, count, active, joined, onClick }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-base ring-1 transition ${
        active ? 'bg-amber-400/15 text-amber-200 ring-amber-400/40' : 'bg-black/60 text-stone-100 ring-white/15 hover:ring-amber-300/40'
      }`}
    >
      {joined && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-label="joined" />}
      {label}
      <span className="text-sm tabular-nums text-amber-200/70">{count}</span>
    </button>
  );
}

function ReaderCard({ reader, selectedBook, myProgress }) {
  const sameBook = !reader.isMe && selectedBook && reader.bookId === selectedBook.id;
  const diff = sameBook ? Math.round(reader.progress - myProgress) : 0;

  return (
    <SpotlightCard
      className="reader-card !rounded-2xl !p-6"
      spotlightColor="#fbbf24"
      intensity={0.14}
      borderGlow={0.7}
      style={{
        '--spotlight-card-surface': 'rgba(14,11,20,0.94)',
        '--spotlight-card-border': reader.isMe ? 'rgba(251,191,36,0.4)' : 'rgba(255,255,255,0.07)',
      }}
    >
    <article>
      <header className="flex items-center gap-3">
        <span className={`flex h-12 w-12 items-center justify-center rounded-full text-lg font-semibold ${avatarColor(reader.username)}`} aria-hidden="true">
          {reader.username[0]?.toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-paper">{reader.isMe ? 'You' : reader.username}</p>
          <p className="text-sm text-stone-300">active {timeAgo(reader.updatedAt)}</p>
        </div>
      </header>

      {reader.book ? (
        <div className="mt-5 flex items-center gap-4">
          <BookCover book={reader.book} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="font-serif text-2xl leading-tight text-amber-50">{reader.book.title}</p>
            <p className="mt-1 text-base text-stone-300">{reader.book.author}</p>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-base text-stone-300">Between books</p>
      )}

      <div className="mt-4">
        <div className="flex items-center justify-between text-base">
          <span className="text-stone-200">Progress</span>
          <span className="font-semibold tabular-nums text-amber-300">{fmtPct(reader.progress)}</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
          <div className="reader-bar h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-300" style={{ width: `${reader.progress}%` }} />
        </div>
        {sameBook && (
          <p className="mt-2 text-sm text-stone-200">
            Same book as you ·{' '}
            {diff === 0 ? 'right beside you' : diff > 0 ? `${diff}% ahead` : `${Math.abs(diff)}% behind`}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {reader.tropes.map((t) => (
          <span key={t} className="rounded-full bg-amber-400/10 px-3 py-1 text-sm text-amber-100 ring-1 ring-amber-300/20">{t}</span>
        ))}
      </div>
    </article>
    </SpotlightCard>
  );
}
