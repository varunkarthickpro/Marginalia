import BookShelf from './BookShelf';
import ProgressController from './ProgressController';
import LockedBanner from './LockedBanner';
import NotesFeed from './NotesFeed';
import AddNoteForm from './AddNoteForm';
import UnlockToast from './UnlockToast';

/** Main view: shelf on top, progress + composer on the left, gated feed on the right. */
export default function ReadingRoom({ m }) {
  const { selectedBook, progress, feed, user } = m;

  // Positions of unlocked community notes, drawn as amber dots on the slider.
  const unlockedMarks = feed.visible
    .filter((n) => n.userId !== user?.id && n.visibility === 'public')
    .map((n) => n.progress_pct);

  return (
    <>
      <BookShelf
        books={m.books}
        selectedId={selectedBook?.id}
        progressByBook={m.progressByBook}
        onSelect={m.selectBook}
        onAddBook={m.addBook}
      />

      {selectedBook && (
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
            <ProgressController
              book={selectedBook}
              progress={progress}
              onChange={m.setProgress}
              unlockedMarks={unlockedMarks}
              nextUnlockAt={feed.nextUnlockAt}
            />
            <AddNoteForm progress={progress} onSubmit={m.addNote} />
          </div>

          <div className="space-y-5">
            <LockedBanner lockedCount={feed.lockedCount} nextUnlockAt={feed.nextUnlockAt} progress={progress} />
            <NotesFeed notes={feed.visible} userId={user?.id} progress={progress} onFlag={m.toggleFlag} />
          </div>
        </div>
      )}

      <UnlockToast event={m.justUnlocked} />
    </>
  );
}
