import { useState } from 'react';
import Bookshelf from './Bookshelf';
import MagicBook from './MagicBook';
import UnlockToast from './UnlockToast';

/**
 * The page is only the bookshelf. Clicking a spine selects the book (so its
 * gated notes load) and summons the MagicBook from that spine's position.
 */
export default function ReadingRoom({ m }) {
  const [open, setOpen] = useState(null); // { id, rect }
  const openBook = open && m.books.find((b) => b.id === open.id);

  function handleOpen(id, rect) {
    m.selectBook(id);
    setOpen({ id, rect });
  }

  return (
    <>
      <Bookshelf
        books={m.books}
        progressByBook={m.progressByBook}
        openId={open?.id}
        onOpen={handleOpen}
        onAddBook={m.addBook}
      />

      {openBook && m.selectedBook?.id === openBook.id && (
        <MagicBook key={openBook.id} book={openBook} from={open.rect} m={m} onClosed={() => setOpen(null)} />
      )}

      <UnlockToast event={m.justUnlocked} />
    </>
  );
}
