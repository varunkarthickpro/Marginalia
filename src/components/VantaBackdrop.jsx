import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/**
 * Full-screen Vanta.js FOG behind the app: a slow, warm amber haze drifting
 * through charcoal — like lamplight in a library. Static gradient fallback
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
        highlightColor: 0x6b4512,
        midtoneColor: 0x1c1e26,
        lowlightColor: 0x101218,
        baseColor: 0x0c0d10,
        blurFactor: 0.6,
        speed: 0.7,
        zoom: 0.7,
      });
      } catch {
        /* no WebGL — the CSS gradient below stays visible */
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
      effect?.destroy();
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <div
        ref={ref}
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(180,116,30,0.18),transparent_55%),radial-gradient(ellipse_at_85%_80%,rgba(120,80,20,0.12),transparent_50%)]"
      />
      {/* Vignette keeps text contrast high over the moving fog */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,13,16,0.25)_0%,rgba(12,13,16,0.7)_65%,rgba(12,13,16,0.95)_100%)]" />
    </div>
  );
}
