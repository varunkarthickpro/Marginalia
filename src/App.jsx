import { useState } from 'react';
import { useLenis } from 'lenis/react';
import Header from './components/Header';
import ReadingRoom from './components/ReadingRoom';
import TropeLounges from './components/TropeLounges';
import SmoothScroll from './components/SmoothScroll';
import VantaBackdrop from './components/VantaBackdrop';
import MagicCursor from './components/MagicCursor';
import MagicLogo from './components/MagicLogo';
import FloatingCandles from './components/FloatingCandles';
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
    <div id="top" className="relative min-h-screen overflow-x-clip">
      <SmoothScroll />
      <VantaBackdrop />
      <MagicCursor />
      <FloatingCandles />
      <Header tab={tab} onTab={switchTab} onReset={handleReset} showReset={isLocalMode} />

      <main className="relative mx-auto w-full px-3 sm:px-6 lg:px-10">
        <MagicLogo />
        {m.loading ? (
          <p className="pt-16 text-center font-serif italic text-amber-100/50">Lighting the candles…</p>
        ) : m.error ? (
          <div className="mx-auto mt-16 max-w-md rounded-2xl border border-rose-400/30 bg-rose-500/5 p-6 text-center">
            <p className="font-cinzel text-xl text-paper">The library is unreachable</p>
            <p className="mt-2 text-sm text-stone-400">{m.error}</p>
            <p className="mt-2 text-xs text-stone-500">Is the API running? Try <code>npm run dev:full</code>.</p>
            <button onClick={m.retry} className="mt-4 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-amber-300">Try again</button>
          </div>
        ) : tab === 'room' ? (
          <ReadingRoom m={m} />
        ) : (
          <TropeLounges selectedBook={m.selectedBook} myProgress={m.progress} refreshKey={`${m.selectedBook?.id}:${m.progress}`} />
        )}
      </main>
    </div>
  );
}
