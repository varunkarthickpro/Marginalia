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
  const W = wide ? Math.min(1184, window.innerWidth * 0.77) : window.innerWidth * 0.92;
  const H = Math.min(720, window.innerHeight * 0.76);
  return { wide, W, H, pageW: wide ? W / 2 : W, D: wide ? 30 : 22 };
}

/**
 * The enchanted book. It rises out of its slot on the shelf, glides to the
 * centre of the screen with a trail of sparks, turns to face you and opens:
 *   left page  → your progress slider and quill (add a note)
 *   right page → the margins: every note unlocked up to where you are.
 */
/**
 * The page block's edges: thin striped "paper stack" faces standing out of the page
 * plane (top, bottom and the outer fore-edge) so the book has real thickness in 3D.
 */
function PageEdges({ side, D }) {
  const fore =
    side === 'right'
      ? { left: '100%', transformOrigin: '0% 50%', transform: 'rotateY(-90deg)' }
      : { right: '100%', transformOrigin: '100% 50%', transform: 'rotateY(90deg)' };
  return (
    <>
      <div className="page-edge-v absolute top-0 h-full" style={{ width: D, ...fore }} aria-hidden="true" />
      <div className="page-edge-h absolute left-0 w-full" style={{ top: '100%', height: D, transformOrigin: '50% 0%', transform: 'rotateX(90deg)' }} aria-hidden="true" />
      <div className="page-edge-h absolute left-0 w-full" style={{ bottom: '100%', height: D, transformOrigin: '50% 100%', transform: 'rotateX(-90deg)' }} aria-hidden="true" />
    </>
  );
}

export default function MagicBook({ book, from, m, onClosed }) {
  const [{ wide, W, H, pageW, D }] = useState(measure);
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

  // Pause background effects while the book is open, and mark the page so the logo stops casting sparks.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('marginalia:background', { detail: { paused: true } }));
    document.documentElement.dataset.bookOpen = 'true';
    return () => {
      window.dispatchEvent(new CustomEvent('marginalia:background', { detail: { paused: false } }));
      delete document.documentElement.dataset.bookOpen;
    };
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(rootRef);
      const [stage, fly, lift, spread, cover, backdrop] = ['.mb-stage', '.mb-fly', '.mb-lift', '.mb-spread', '.mb-cover', '.mb-backdrop'].map((s) => q(s)[0]);
      const shift = wide ? -pageW / 2 : 0;
      const TILT = wide ? 7 : 2; // pages rise from the spine like a real open book

      // Where the spine sits now, relative to the screen centre.
      const sx = from.left + from.width / 2 - window.innerWidth / 2;
      const sy = from.top + from.height / 2 - window.innerHeight / 2;
      const s0 = Math.max(0.12, from.height / H);

      gsap.set(stage, { xPercent: -50, yPercent: -50 });
      gsap.set(spread, { x: shift, force3D: true });
      gsap.set(cover, { rotationY: 0, z: D, force3D: true });
      gsap.set(q('.mb-left-wrap'), { rotationY: TILT, transformOrigin: '100% 50%' });
      gsap.set(q('.mb-right-wrap'), { rotationY: 0, transformOrigin: '0% 50%' });
      gsap.set(q('.mb-left-wrap, .mb-left-content, .mb-right-content, .mb-close, .mb-shadow'), { autoAlpha: 0 });

      if (prefersReducedMotion()) {
        gsap.set(fly, { x: 0, y: 0, scale: 1, rotationY: 0 });
        gsap.set(spread, { x: 0 });
        gsap.set(cover, { autoAlpha: 0 });
        gsap.set(q('.mb-spine-face'), { autoAlpha: 0 });
        gsap.set(q('.mb-right-wrap'), { rotationY: -TILT });
        gsap.set(backdrop, { opacity: 1 });
        gsap.set(q('.mb-left-wrap, .mb-left-content, .mb-right-content, .mb-close, .mb-shadow'), { autoAlpha: 1 });
        tlRef.current = gsap.timeline();
        return;
      }

      // Sparkle trail computed from GSAP's own values — no layout reads during the flight.
      let frame = 0;
      const trail = () => {
        if (frame++ % 3) return;
        const x = window.innerWidth / 2 + gsap.getProperty(fly, 'x') + (wide ? 0 : 0);
        const y = window.innerHeight / 2 + gsap.getProperty(fly, 'y') + gsap.getProperty(lift, 'y');
        castSparkles(x, y, 2, { spread: 1.6, up: 0.3, life: 0.9 });
      };

      const FLIGHT = 1.35;
      const OPEN = 1.35;
      const tl = gsap.timeline({ defaults: { force3D: true } });

      tl.set(fly, { willChange: 'transform' })
        .to(backdrop, { opacity: 1, duration: 0.8, ease: 'sine.out' }, 0)
        // One continuous flight: from the spine (edge-on) to the centre, turning its cover to you…
        .fromTo(
          fly,
          { x: sx, y: sy, scale: s0, rotationY: 84 },
          { x: 0, y: 0, scale: 1, rotationY: 0, duration: FLIGHT, ease: 'power3.inOut', onUpdate: trail },
          0,
        )
        // …while it arcs up out of the shelf and settles (a separate layer, so the path is a smooth curve).
        .fromTo(lift, { y: 0 }, { y: -110, duration: FLIGHT * 0.45, ease: 'sine.out' }, 0)
        .to(lift, { y: 0, duration: FLIGHT * 0.55, ease: 'sine.inOut' }, FLIGHT * 0.45)
        .set(fly, { willChange: 'auto' }) // re-rasterise at full size so the cover is crisp
        .add(() => castSparkles(window.innerWidth / 2, window.innerHeight / 2, 50, { spread: 4.5, up: 1.1 }), FLIGHT - 0.1)
        // The cover swings open as the flight finishes — no pause between the two.
        .addLabel('open', FLIGHT - 0.18)
        .to(q('.mb-shadow'), { autoAlpha: 1, duration: 0.8, ease: 'sine.out' }, FLIGHT * 0.6)
        .to(cover, { rotationY: -180, duration: OPEN, ease: 'power2.inOut' }, 'open')
        .to(spread, { x: 0, duration: OPEN, ease: 'power2.inOut' }, 'open')
        .to(q('.mb-right-wrap'), { rotationY: -TILT, duration: OPEN, ease: 'power2.inOut' }, 'open')
        .to(q('.mb-spine-face'), { autoAlpha: 0, duration: 0.35 }, `open+=${OPEN * 0.25}`)
        .to(q('.mb-right-content'), { autoAlpha: 1, duration: 0.6, ease: 'sine.out' }, `open+=${OPEN * 0.6}`)
        .set(q('.mb-left-wrap'), { autoAlpha: 1 }, `open+=${OPEN * 0.55}`) // hidden under the cover's back by now
        .to(q('.mb-left-content'), { autoAlpha: 1, duration: 0.5, ease: 'sine.out' }, `open+=${OPEN * 0.9}`)
        .set(cover, { autoAlpha: 0 }, `open+=${OPEN}`)
        .to(q('.mb-close'), { autoAlpha: 1, duration: 0.4 }, `open+=${OPEN * 0.8}`)
        .add(() => {
          // very gentle levitation while you read
          idleRef.current = gsap.to([lift, q('.mb-ink')[0]], { y: -4, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, force3D: true });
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
    gsap.to(rootRef.current.querySelectorAll('.mb-lift, .mb-ink'), { y: 0, duration: 0.25, ease: 'sine.out' });
    tl.eventCallback('onReverseComplete', onClosed);
    tl.timeScale(1.3).reverse();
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

  const boardBg = `radial-gradient(ellipse at 40% 30%, ${light} 0%, ${base} 50%, ${edge} 100%)`;

  return (
    <div ref={rootRef} className="book-content fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${book.title} — margins`}>
      <div className="mb-backdrop absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(60,40,15,0.55)_0%,rgba(14,10,22,0.9)_45%,rgba(3,3,8,0.97)_100%)] opacity-0" onClick={close} />

      <div className="mb-stage absolute left-1/2 top-1/2" style={{ width: W, height: H, perspective: 2200 }}>
        <div className="mb-shadow pointer-events-none absolute -bottom-16 left-[4%] right-[4%] h-28 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.75),transparent_70%)]" aria-hidden="true" />
        <div className="mb-fly preserve-3d relative h-full w-full">
          <div className="mb-lift preserve-3d absolute inset-0">
          <div className="mb-spread preserve-3d absolute inset-0">

            {wide && (
              <div className="mb-left-wrap preserve-3d absolute left-0 top-0 h-full" style={{ width: pageW }}>
                {/* back board (leather) peeking out around the page block */}
                <div className="absolute -bottom-3 -left-4 -top-3 right-0 rounded-l-lg" style={{ background: boardBg, transform: 'translateZ(-3px)' }} aria-hidden="true" />
                <div className="page-left-paper absolute inset-0 rounded-l-md" aria-hidden="true" />
                <PageEdges side="left" D={D} />
              </div>
            )}

            <div className="mb-right-wrap preserve-3d absolute right-0 top-0 h-full" style={{ width: pageW }}>
              <div className={`absolute -bottom-3 -right-4 -top-3 ${wide ? 'left-0 rounded-r-lg' : '-left-4 rounded-lg'}`} style={{ background: boardBg, transform: 'translateZ(-3px)' }} aria-hidden="true" />
              <div className={`${wide ? 'page-right-paper rounded-r-md' : 'page-single-paper rounded-md'} absolute inset-0`} aria-hidden="true" />
              <PageEdges side="right" D={D} />
            </div>

            {/* Spine face: the leather spine you see while the closed book turns towards you */}
            <div
              className="mb-spine-face absolute top-0 h-full"
              style={{ left: wide ? pageW : 0, width: D, background: `linear-gradient(90deg, ${edge}, ${light} 45%, ${base} 70%, ${edge})`, transformOrigin: '0% 50%', transform: 'rotateY(-90deg)' }}
              aria-hidden="true"
            >
              <div className="absolute inset-x-0 top-[12%] h-1 bg-amber-300/60" />
              <div className="absolute inset-x-0 bottom-[12%] h-1 bg-amber-300/60" />
            </div>

            {/* The cover: front = tooled leather, back = endpaper */}
            <div className="mb-cover preserve-3d absolute right-0 top-0 h-full" style={{ width: pageW, transformOrigin: '0% 50%' }}>
              <div
                className="backface-hidden absolute -bottom-3 -right-4 -top-3 left-0 flex flex-col items-center justify-center overflow-hidden rounded-r-lg p-8 text-center shadow-[0_30px_80px_rgba(0,0,0,0.7)]"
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
                    decoding="async"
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
              <div className="backface-hidden page-left-paper absolute inset-0 rounded-l-md" style={{ transform: 'rotateY(180deg)' }} aria-hidden="true">
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="font-display text-2xl text-[#8a6a3a]/40">Ex Libris</p>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* Ink layer: the readable, scrollable content. It is flat (no 3D rotation) and sits
            above the tilted paper, because Chrome can't scroll content inside rotated 3D layers. */}
        <div className="mb-ink pointer-events-none absolute inset-0">
          {wide && (
            <div className="mb-paper pointer-events-auto absolute bottom-1 left-2 top-1 overflow-hidden rounded-l-md" style={{ width: pageW - 10 }}>
              <div className="mb-left-content thin-scroll h-full overflow-y-auto p-8 pr-12" data-lenis-prevent>
                {leftContent}
              </div>
            </div>
          )}
          <div
            className={`mb-paper pointer-events-auto absolute bottom-1 top-1 overflow-hidden ${wide ? 'right-2 rounded-r-md' : 'left-1 right-1 rounded-md'}`}
            style={wide ? { width: pageW - 10 } : undefined}
          >
            <div className="mb-right-content thin-scroll h-full overflow-y-auto p-6 sm:p-8 sm:pl-12" data-lenis-prevent>
              {!wide && <div className="mb-6">{leftContent}</div>}
              {rightContent}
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
