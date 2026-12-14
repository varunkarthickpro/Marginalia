import { useRef } from 'react';
import { ArrowUp } from 'lucide-react';
import { useLenis } from 'lenis/react';
import Bookshelf from './Bookshelf';
import ProgressController from './ProgressController';
import LockedBanner from './LockedBanner';
import NotesFeed from './NotesFeed';
import AddNoteForm from './AddNoteForm';
import UnlockToast from './UnlockToast';
import SplitText from './reactbits/SplitText';
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion';

/**
 * Shelf on top; below it the chosen book lies open:
 * left page = your progress + pen, right page = the margins (gated notes).
 */
export default function ReadingRoom({ m }) {
  const { selectedBook, progress, feed, user } = m;
  const bookRef = useRef(null);
  const firstOpen = useRef(true);
  const lenis = useLenis();

  // Open-the-book animation: pages swing open from the gutter whenever a new book is chosen.
  useGSAP(
    () => {
      if (!selectedBook || prefersReducedMotion()) return;
      const tl = gsap.timeline({
        defaults: { duration: 1, ease: 'power3.out' },
        scrollTrigger: firstOpen.current ? { trigger: bookRef.current, start: 'top 80%', once: true } : undefined,
      });
      tl.from('.page-left', { rotationY: 70, transformOrigin: '100% 50%', opacity: 0 })
        .from('.page-right', { rotationY: -70, transformOrigin: '0% 50%', opacity: 0 }, '<')
        .from('.gutter', { scaleY: 0, opacity: 0, duration: 0.6 }, '<0.2');
      firstOpen.current = false;
    },
    { scope: bookRef, dependencies: [selectedBook?.id], revertOnUpdate: true },
  );

  const unlockedMarks = feed.visible
    .filter((n) => n.userId !== user?.id && n.visibility === 'public')
    .map((n) => n.progress_pct);

  return (
    <>
      <Bookshelf
        books={m.books}
        selectedId={selectedBook?.id}
        progressByBook={m.progressByBook}
        onSelect={m.selectBook}
        onAddBook={m.addBook}
      />

      {selectedBook && (
        <section id="margins" ref={bookRef} className="relative mt-16 [perspective:2000px]" aria-label={`Margins of ${selectedBook.title}`}>
          <div className="relative grid rounded-[32px] border border-white/[0.07] bg-ink-900/60 shadow-[0_60px_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-xl lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
            {/* Book gutter — the fold between the two pages */}
            <div className="gutter pointer-events-none absolute inset-y-8 left-[420px] hidden w-16 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(0,0,0,0.3)_42%,rgba(251,191,36,0.1)_50%,rgba(0,0,0,0.3)_58%,transparent)] lg:block" aria-hidden="true" />

            {/* Left page */}
            <div className="page-left relative p-5 sm:p-8 lg:pr-12">
              <div className="space-y-6 lg:sticky lg:top-24">
                <header>
                  <p className="text-[0.7rem] font-semibold uppercase tracking-[0.35em] text-amber-300/80">The margins of</p>
                  <SplitText
                    key={selectedBook.id}
                    tag="h2"
                    text={selectedBook.title}
                    className="mt-2 font-serif text-3xl font-semibold leading-tight text-paper sm:text-4xl"
                    textAlign="left"
                    splitType="chars"
                    effect="flip"
                    delay={28}
                    duration={0.9}
                    trigger="load"
                  />
                  <p className="mt-1 text-sm text-stone-400">
                    {selectedBook.author} · {selectedBook.totalPages} pages
                  </p>
                </header>
                <ProgressController
                  book={selectedBook}
                  progress={progress}
                  onChange={m.setProgress}
                  unlockedMarks={unlockedMarks}
                  nextUnlockAt={feed.nextUnlockAt}
                />
                <AddNoteForm progress={progress} onSubmit={m.addNote} />
              </div>
            </div>

            {/* Right page — faint ruled paper with a margin line */}
            <div className="page-right relative rounded-b-[32px] border-t border-white/[0.05] p-5 sm:p-8 lg:rounded-bl-none lg:rounded-r-[32px] lg:border-t-0 lg:pl-12">
              <div
                className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-60 [background-image:repeating-linear-gradient(transparent,transparent_31px,rgba(244,239,230,0.035)_32px)]"
                aria-hidden="true"
              />
              <div className="pointer-events-none absolute inset-y-0 left-6 hidden w-px bg-rose-400/15 sm:block lg:left-8" aria-hidden="true" />
              <div className="relative space-y-5">
                <LockedBanner lockedCount={feed.lockedCount} nextUnlockAt={feed.nextUnlockAt} progress={progress} />
                <NotesFeed notes={feed.visible} userId={user?.id} progress={progress} onFlag={m.toggleFlag} bookId={selectedBook.id} />
                <button
                  onClick={() => lenis?.scrollTo(0, { duration: 1.4 })}
                  className="mx-auto flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-1.5 text-xs text-stone-400 transition hover:border-amber-400/50 hover:text-amber-300"
                >
                  <ArrowUp className="h-3.5 w-3.5" /> Back to the shelf
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <UnlockToast event={m.justUnlocked} />
    </>
  );
}
