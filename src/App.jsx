import { useState } from 'react';
import Header from './components/Header';
import ReadingRoom from './components/ReadingRoom';
import TropeLounges from './components/TropeLounges';
import { useMarginalia } from './hooks/useMarginalia';
import { isLocalMode } from './api';

export default function App() {
  const m = useMarginalia();
  const [tab, setTab] = useState('room');

  async function handleReset() {
    if (window.confirm('Reset all demo data? Your added books, notes and progress will be cleared.')) {
      await m.resetDemo();
    }
  }

  return (
    <div className="min-h-screen">
      <Header tab={tab} onTab={setTab} onReset={handleReset} showReset={isLocalMode} />

      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        {m.loading ? (
          <p className="pt-16 text-center text-stone-500">Opening your books…</p>
        ) : tab === 'room' ? (
          <ReadingRoom m={m} />
        ) : (
          <TropeLounges
            selectedBook={m.selectedBook}
            myProgress={m.progress}
            refreshKey={`${m.selectedBook?.id}:${m.progress}`}
          />
        )}
      </main>

      <footer className="border-t border-ink-800 py-6 text-center text-xs text-stone-600">
        Marginalia · notes unlock only when you reach them{isLocalMode && ' · demo data stored in your browser'}
      </footer>
    </div>
  );
}
