import { useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion';

// [left %, top px, height px, scale]
const CANDLES = [
  [6, 40, 70, 0.9], [16, 120, 90, 1], [27, 30, 60, 0.75], [72, 50, 80, 0.85],
  [83, 140, 95, 1], [93, 60, 65, 0.8], [44, 8, 55, 0.6], [58, 150, 75, 0.7],
];

/** Candles hovering in mid-air, bobbing gently with flickering flames. */
export default function FloatingCandles() {
  const ref = useRef(null);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.utils.toArray('.candle').forEach((c) => {
        gsap.to(c, {
          y: gsap.utils.random(-22, -10),
          rotation: gsap.utils.random(-3, 3),
          duration: gsap.utils.random(2.6, 4.2),
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          delay: gsap.utils.random(0, 2),
        });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden">
      {CANDLES.map(([left, top, h, s], i) => (
        <div key={i} className="candle absolute" style={{ left: `${left}%`, top, transform: `scale(${s})`, opacity: 0.55 + s * 0.4 }}>
          {/* halo */}
          <div className="absolute -left-8 -top-10 h-20 w-[calc(100%+4rem)] rounded-full bg-amber-300/25 blur-xl" />
          {/* flame */}
          <div className="flame absolute -top-5 left-1/2 h-6 w-3 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-gradient-to-t from-orange-500 via-amber-300 to-yellow-50 shadow-[0_0_18px_6px_rgba(251,191,36,0.55)]" />
          {/* wick */}
          <div className="absolute -top-1 left-1/2 h-1.5 w-px -translate-x-1/2 bg-stone-900" />
          {/* wax */}
          <div className="w-4 rounded-sm bg-gradient-to-r from-amber-100/70 via-[#fff8e6] to-amber-100/60 shadow-[inset_-2px_0_3px_rgba(0,0,0,0.15)]" style={{ height: h }} />
        </div>
      ))}
    </div>
  );
}
