import { useEffect, useRef } from 'react';
import { ReactLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger } from '../lib/motion';

/**
 * Lenis smooth scrolling for the whole page, driven by GSAP's ticker so
 * ScrollTrigger animations stay perfectly in sync (no double rAF loops).
 */
export default function SmoothScroll() {
  const lenisRef = useRef(null);

  useEffect(() => {
    const update = (time) => lenisRef.current?.lenis?.raf(time * 1000); // GSAP time is in seconds
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    const unsubscribe = lenisRef.current?.lenis?.on('scroll', ScrollTrigger.update);
    return () => {
      gsap.ticker.remove(update);
      unsubscribe?.();
    };
  }, []);

  return <ReactLenis root ref={lenisRef} options={{ autoRaf: false, lerp: 0.075, wheelMultiplier: 0.95, smoothWheel: true, anchors: { offset: -88 } }} />;
}
