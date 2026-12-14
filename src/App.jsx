import { useState } from 'react';
import { useLenis } from 'lenis/react';
import Header from './components/Header';
import SmoothScroll from './components/SmoothScroll';
import VantaBackdrop from './components/VantaBackdrop';
import ReadingRoom from './components/ReadingRoom';
import TropeLounges from './components/TropeLounges';
import { useMarginalia } from './hooks/useMarginalia';
import { isLocalMode } from './api';

export default function App() {
  const m = useMarginalia();
  const [tab, setTab] = useState('room');
  const lenis = useLenis();

  function switchTab(next) {
    setTab(next);
    lenis?.scrollTo(0, { immediate: true });
  }

  async function handleReset() {
    if (window.confirm('Reset all demo data? Your added books, notes and progress will be cleared.')) {
      await m.resetDemo();
    }
  }

  return (
    <div id="top" className="relative min-h-screen">
      <SmoothScroll />
      <VantaBackdrop />
      <Header tab={tab} onTab={switchTab} onReset={handleReset} showReset={isLocalMode} />

      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        {m.loading ? (
          <p className="pt-16 text-center text-stone-500">Opening your books…</p>
        ) : m.error ? (
          <div className="mx-auto mt-16 max-w-md rounded-2xl border border-rose-400/30 bg-rose-500/5 p-6 text-center">
            <p className="font-serif text-xl text-paper">Can’t reach the Marginalia server</p>
            <p className="mt-2 text-sm text-stone-400">{m.error}</p>
            <p className="mt-2 text-xs text-stone-500">Is the API running? Try <code>npm run dev:full</code>.</p>
            <button onClick={m.retry} className="mt-4 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-amber-300">Try again</button>
          </div>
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

      <footer className="border-t border-white/[0.06] py-6 text-center text-xs text-stone-600">
        Marginalia · notes unlock only when you reach them{isLocalMode && ' · demo data stored in your browser'}{!isLocalMode && ' · synced to the server'}
      </footer>
    </div>
  );
}
