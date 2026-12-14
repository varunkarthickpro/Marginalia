import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useLenis } from 'lenis/react';
import ProgressController from './ProgressController';
import AddNoteForm from './AddNoteForm';
import LockedBanner from './LockedBanner';
import NotesFeed from './NotesFeed';
import { bookPalette } from './Bookshelf';
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion';
import { castSparkles } from '../lib/sparkles';
import { coverUrl, findCoverId } from '../lib/openLibrary';

/** Measures the open spread for this screen. Narrow screens get a single page. */
function measure() {
  const wide = window.innerWidth >= 900;
  const W = wide ? Math.min(1480, window.innerWidth * 0.96) : window.innerWidth * 0.96;
  const H = Math.min(900, window.innerHeight * 0.92);
  return { wide, W, H, pageW: wide ? W / 2 : W };
}

/**
 * The enchanted book. It rises out of its slot on the shelf, glides to the
 * centre of the screen with a trail of sparks, turns to face you and opens:
 *   left page  → your progress slider and quill (add a note)
 *   right page → the margins: every note unlocked up to where you are.
 */
export default function MagicBook({ book, from, m, onClosed }) {
  const [{ wide, W, H, pageW }] = useState(measure);
  const [coverId, setCoverId] = useState(book.coverId ?? null);
  const rootRef = useRef(null);
  const tlRef = useRef(null);
  const idleRef = useRef(null);
  const closingRef = useRef(false);
  const lenis = useLenis();
  const [edge, base, light] = bookPalette(book);
  const { progress, feed, user } = m;

  useEffect(() => {
    let alive = true;
    findCoverId(book).then((id) => alive && id && setCoverId(id));
    return () => {
      alive = false;
    };
  }, [book]);

  // Freeze page scrolling while the book is open.
  useEffect(() => {
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

  useGSAP(
    () => {
      const q = gsap.utils.selector(rootRef);
      const [stage, fly, spread, cover, backdrop] = ['.mb-stage', '.mb-fly', '.mb-spread', '.mb-cover', '.mb-backdrop'].map((s) => q(s)[0]);
      const shift = wide ? -pageW / 2 : 0;

      // Where the spine sits now, relative to the screen centre.
      const sx = from.left + from.width / 2 - window.innerWidth / 2;
      const sy = from.top + from.height / 2 - window.innerHeight / 2;
      const s0 = Math.max(0.12, from.height / H);

      gsap.set(stage, { xPercent: -50, yPercent: -50 });
      gsap.set(spread, { x: shift });
      gsap.set(q('.mb-left-page, .mb-left-content, .mb-right-content'), { autoAlpha: 0 });
      gsap.set(q('.mb-close'), { autoAlpha: 0 });

      if (prefersReducedMotion()) {
        gsap.set(fly, { x: 0, y: 0, scale: 1, rotationY: 0 });
        gsap.set(spread, { x: 0 });
        gsap.set(cover, { autoAlpha: 0 });
        gsap.set(backdrop, { opacity: 1 });
        gsap.set(q('.mb-left-page, .mb-left-content, .mb-right-content, .mb-close'), { autoAlpha: 1 });
        tlRef.current = gsap.timeline();
        return;
      }

      let frame = 0;
      const trail = () => {
        if (frame++ % 2) return;
        const r = fly.getBoundingClientRect();
        castSparkles(r.left + r.width / 2, r.top + r.height / 2, 3, { spread: 2.2, up: 0.4, life: 1.1 });
      };

      const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
      tl.to(backdrop, { opacity: 1, duration: 0.9, ease: 'power1.out' }, 0)
        // 1. rises out of the shelf, still edge-on like a spine
        .fromTo(
          fly,
          { x: sx, y: sy, scale: s0, rotationY: 82, rotationZ: 0, opacity: 1 },
          { y: sy - 90, scale: s0 * 1.2, rotationY: 70, rotationZ: -6, duration: 0.6, ease: 'power2.out', onUpdate: trail },
          0,
        )
        // 2. floats to the centre and turns its cover towards you
        .to(fly, { x: 0, y: 0, scale: 1, rotationY: 0, rotationZ: 0, duration: 1.15, onUpdate: trail })
        .add(() => castSparkles(window.innerWidth / 2, window.innerHeight / 2, 70, { spread: 5, up: 1.2 }))
        // 3. the cover swings open
        .to(cover, { rotationY: -180, duration: 1.2, ease: 'power2.inOut' }, '+=0.12')
        .to(spread, { x: 0, duration: 1.2, ease: 'power2.inOut' }, '<')
        .to(q('.mb-right-content'), { autoAlpha: 1, duration: 0.5 }, '<0.55')
        .set(q('.mb-left-page'), { autoAlpha: 1 }, '<0.6') // appears once the cover has swung past it
        .set(cover, { autoAlpha: wide ? 1 : 0 })
        .to(q('.mb-left-content'), { autoAlpha: 1, duration: 0.45 })
        .set(cover, { autoAlpha: 0 })
        .to(q('.mb-close'), { autoAlpha: 1, duration: 0.3 }, '<')
        .add(() => {
          // gentle levitation while you read
          idleRef.current = gsap.to(fly, { y: -4, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        });
      tlRef.current = tl;
    },
    { scope: rootRef },
  );

  function close() {
    if (closingRef.current) return;
    closingRef.current = true;
    idleRef.current?.kill();
    const tl = tlRef.current;
    if (!tl || prefersReducedMotion()) {
      onClosed();
      return;
    }
    gsap.set(rootRef.current.querySelector('.mb-fly'), { y: 0 });
    tl.eventCallback('onReverseComplete', onClosed);
    tl.timeScale(1.6).reverse();
  }

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const unlockedMarks = feed.visible.filter((n) => n.userId !== user?.id && n.visibility === 'public').map((n) => n.progress_pct);

  const leftContent = (
    <div className="space-y-5">
      <header className="flex items-start gap-4">
        {coverId && <img src={coverUrl(coverId, 'M')} alt="" className="hidden h-32 w-[5.5rem] shrink-0 rounded-sm object-cover shadow-lg ring-1 ring-amber-200/20 sm:block" />}
        <div className="min-w-0">
          <p className="font-cinzel text-[0.65rem] uppercase tracking-[0.35em] text-amber-300/80">The margins of</p>
          <h2 className="mt-1 font-cinzel text-3xl font-semibold leading-tight text-amber-50 sm:text-4xl">{book.title}</h2>
          <p className="mt-1 font-serif text-xl italic text-stone-400">
            {book.author} · {book.totalPages} pages
          </p>
        </div>
      </header>
      <ProgressController book={book} progress={progress} onChange={m.setProgress} unlockedMarks={unlockedMarks} nextUnlockAt={feed.nextUnlockAt} />
      <AddNoteForm progress={progress} onSubmit={m.addNote} />
    </div>
  );

  const rightContent = (
    <div className="space-y-5">
      <LockedBanner lockedCount={feed.lockedCount} nextUnlockAt={feed.nextUnlockAt} progress={progress} />
      <NotesFeed notes={feed.visible} userId={user?.id} progress={progress} onFlag={m.toggleFlag} bookId={book.id} />
    </div>
  );

  const pageBase = 'absolute top-0 h-full overflow-hidden page-paper shadow-[inset_0_0_60px_rgba(0,0,0,0.55)]';

  return (
    <div ref={rootRef} className="book-content fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${book.title} — margins`}>
      <div className="mb-backdrop absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,14,30,0.75),rgba(3,3,8,0.92))] opacity-0 backdrop-blur-[3px]" onClick={close} />

      <div className="mb-stage absolute left-1/2 top-1/2" style={{ width: W, height: H, perspective: 2600 }}>
        <div className="mb-fly preserve-3d relative h-full w-full will-change-transform">
          <div className="mb-spread preserve-3d absolute inset-0">
            {/* glow under the book */}
            <div className="pointer-events-none absolute -inset-10 rounded-[40px] bg-amber-400/10 blur-3xl" aria-hidden="true" />

            {wide && (
              <div className={`mb-left-page ${pageBase} left-0 rounded-l-xl border-r border-black/40`} style={{ width: pageW }}>
                <div className="mb-left-content thin-scroll h-full overflow-y-auto p-8 pr-10" data-lenis-prevent>
                  {leftContent}
                </div>
                <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/50 to-transparent" aria-hidden="true" />
              </div>
            )}

            <div className={`${pageBase} right-0 ${wide ? 'rounded-r-xl' : 'rounded-xl'}`} style={{ width: pageW }}>
              <div className="mb-right-content thin-scroll h-full overflow-y-auto p-5 sm:p-8 sm:pl-10" data-lenis-prevent>
                {!wide && <div className="mb-6">{leftContent}</div>}
                {rightContent}
              </div>
              {wide && <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/50 to-transparent" aria-hidden="true" />}
            </div>

            {/* The cover: front = tooled leather, back = endpaper */}
            <div className="mb-cover preserve-3d absolute right-0 top-0 h-full" style={{ width: pageW, transformOrigin: '0% 50%', transform: 'translateZ(2px)' }}>
              <div
                className="backface-hidden absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-r-xl p-8 text-center shadow-[0_30px_80px_rgba(0,0,0,0.7)]"
                style={{ background: `radial-gradient(ellipse at 40% 30%, ${light} 0%, ${base} 45%, ${edge} 100%)` }}
              >
                <div className="pointer-events-none absolute inset-4 rounded-lg border-2 border-amber-300/50" aria-hidden="true" />
                <div className="pointer-events-none absolute inset-6 rounded-md border border-amber-300/30" aria-hidden="true" />
                {['left-5 top-5', 'right-5 top-5', 'left-5 bottom-5', 'right-5 bottom-5'].map((pos) => (
                  <span key={pos} className={`absolute ${pos} h-6 w-6 rotate-45 border-2 border-amber-300/60`} aria-hidden="true" />
                ))}
                {coverId ? (
                  <img
                    src={coverUrl(coverId, 'L')}
                    alt=""
                    className="mb-6 max-h-[45%] rounded-[40%_40%_6px_6px] border-4 border-amber-300/50 object-cover shadow-2xl"
                  />
                ) : (
                  <div className="mb-6 flex h-28 w-28 items-center justify-center rounded-full border-2 border-amber-300/50 bg-black/20 font-display text-5xl text-amber-200/80">
                    {book.title[0]}
                  </div>
                )}
                <h3 className="font-cinzel text-2xl font-bold uppercase leading-snug tracking-[0.12em] text-amber-100 [text-shadow:0_2px_6px_rgba(0,0,0,0.8)] sm:text-3xl">
                  {book.title}
                </h3>
                <div className="my-4 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />
                <p className="font-serif text-lg italic text-amber-100/80">{book.author}</p>
              </div>
              <div className="backface-hidden page-paper absolute inset-0 rounded-l-xl" style={{ transform: 'rotateY(180deg)' }} aria-hidden="true">
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="font-display text-2xl text-amber-200/20">Ex Libris</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={close}
        className="mb-close fixed right-4 top-4 z-[60] inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-black/60 px-4 py-2 font-cinzel text-xs tracking-[0.2em] text-amber-100 backdrop-blur hover:border-amber-300/70 hover:text-amber-50"
      >
        <X className="h-4 w-4" /> CLOSE THE BOOK
      </button>
    </div>
  );
}
