import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/**
 * Full-screen Vanta.js FOG behind the app: violet night mist with warm
 * candlelight, under two layers of twinkling stars. Static gradient fallback
 * for reduced-motion users or if WebGL is unavailable.
 */
export default function VantaBackdrop() {
  const ref = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return undefined;
    let effect;
    let cancelled = false;
    // three.js + Vanta are ~700 KB, so they load after first paint in their own chunk.
    Promise.all([import('three'), import('vanta/dist/vanta.fog.min')]).then(([THREE, fogModule]) => {
      if (cancelled || !ref.current) return;
      // Vanta's UMD build ends up as { default: { default: FOG } } after Vite's CJS interop.
      let FOG = fogModule;
      while (FOG && typeof FOG !== 'function') FOG = FOG.default;
      if (!FOG) return;
      try {
      effect = FOG({
        el: ref.current,
        THREE,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200,
        minWidth: 200,
        // Enchanted night: violet mist with a warm candle glow
        highlightColor: 0x5a3a12,
        midtoneColor: 0x2a1f4a,
        lowlightColor: 0x0d1024,
        baseColor: 0x07080f,
        blurFactor: 0.65,
        speed: 0.6,
        zoom: 0.65,
      });
      } catch {
        /* no WebGL — the CSS gradient below stays visible */
      }
    }).catch(() => {});
    // Pause the fog while a book is open — frees the GPU for a perfectly smooth flight.
    let paused = false;
    const onBg = (e) => {
      if (!effect) return;
      if (e.detail?.paused && !paused) {
        paused = true;
        cancelAnimationFrame(effect.req);
        effect.req = null;
      } else if (!e.detail?.paused && paused) {
        paused = false;
        effect.animationLoop();
      }
    };
    window.addEventListener('marginalia:background', onBg);
    return () => {
      cancelled = true;
      window.removeEventListener('marginalia:background', onBg);
      effect?.destroy();
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <div
        ref={ref}
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(90,58,160,0.22),transparent_55%),radial-gradient(ellipse_at_85%_80%,rgba(180,116,30,0.14),transparent_50%)]"
      />
      <div className="starfield absolute inset-0" />
      <div className="starfield layer-2 absolute inset-0" />
      {/* Vignette keeps text contrast high over the moving fog */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,8,15,0.15)_0%,rgba(7,8,15,0.6)_65%,rgba(7,8,15,0.95)_100%)]" />
    </div>
  );
}
