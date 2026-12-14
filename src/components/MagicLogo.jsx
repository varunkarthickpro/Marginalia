import { useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion';
import { castSparkles } from '../lib/sparkles';

const WORD = 'Marginalia';

/**
 * Centred logo, always in motion: letters rise in on load, then drift on a
 * slow wave, the gold shimmers across them, and stray sparks pop off it.
 */
export default function MagicLogo() {
  const ref = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const chars = gsap.utils.toArray('.logo-char');
      gsap
        .timeline()
        .from(chars, { y: 60, opacity: 0, rotationX: -90, filter: 'blur(8px)', stagger: 0.06, duration: 1.1, ease: 'back.out(1.7)' })
        .from('.logo-sub', { opacity: 0, y: 10, letterSpacing: '0.8em', duration: 1.2, ease: 'power2.out' }, '-=0.6')
        .add(() => {
          // Endless floating wave through the letters
          chars.forEach((c, i) => {
            gsap.to(c, { y: -10, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.12 });
            gsap.to(c, { rotation: gsap.utils.random(-4, 4), duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.1 });
          });
          gsap.to('.logo-glow', { opacity: 0.9, scale: 1.08, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        });

      // Occasional sparks from a random letter
      const id = setInterval(() => {
        if (document.hidden || !ref.current || document.documentElement.dataset.bookOpen) return;
        const c = chars[(Math.random() * chars.length) | 0];
        const r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        castSparkles(r.left + r.width / 2, r.top + r.height * 0.3, 6, { spread: 1.4, up: 0.8, life: 1.2 });
      }, 900);
      return () => clearInterval(id);
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className="relative mx-auto flex flex-col items-center pt-10 text-center sm:pt-14">
      <div className="logo-glow pointer-events-none absolute left-1/2 top-1/2 h-40 w-[min(640px,90vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/15 opacity-50 blur-3xl" aria-hidden="true" />
      <h1 className="relative font-display text-5xl font-black tracking-wide [perspective:600px] sm:text-7xl md:text-8xl" aria-label={WORD}>
        {WORD.split('').map((ch, i) => (
          <span key={i} className="logo-char gold-shimmer inline-block drop-shadow-[0_4px_18px_rgba(251,191,36,0.35)]" aria-hidden="true">
            {ch}
          </span>
        ))}
      </h1>
      <p className="logo-sub mt-3 font-cinzel text-[0.7rem] uppercase tracking-[0.5em] text-amber-200/60 sm:text-xs">
        notes written in the margins
      </p>
    </div>
  );
}
