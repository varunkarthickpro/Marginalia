import { useEffect, useRef } from 'react';
import { registerSparkleEmitter } from '../lib/sparkles';
import { prefersReducedMotion } from '../lib/motion';

const COLORS = ['255,214,120', '255,240,200', '250,180,70', '200,170,255', '255,255,255'];

/** Pre-renders a soft glowing dot once; particles are drawn by scaling this sprite. */
function makeSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

/**
 * The wand: a custom cursor (see .wand-cursor in index.css) plus a canvas of
 * golden sparks that trail the wand tip and burst on every click.
 */
export default function MagicCursor() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const reduce = prefersReducedMotion();
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (finePointer) document.documentElement.classList.add('wand-cursor');

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const sprite = makeSprite();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const particles = [];
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      canvas.style.width = `${innerWidth}px`;
      canvas.style.height = `${innerHeight}px`;
    };
    resize();

    const spawn = (x, y, n, { spread = 2.6, up = 0.6, life = 1 } = {}) => {
      if (reduce) return;
      for (let i = 0; i < n && particles.length < 600; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = Math.random() * spread;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - up,
          life: (0.5 + Math.random() * 0.6) * life,
          age: 0,
          size: 3 + Math.random() * 7,
          color: COLORS[(Math.random() * COLORS.length) | 0],
          star: Math.random() < 0.25,
          spin: Math.random() * Math.PI,
        });
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    function drawStar(x, y, r, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(${color},${alpha})`;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.lineTo(0, -r);
        ctx.lineTo(r * 0.22, -r * 0.22);
      }
      ctx.fill();
      ctx.restore();
    }

    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 2.2 * dt; // gentle gravity
        p.vx *= 0.985;
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.spin += dt * 3;
        const t = 1 - p.age / p.life;
        const s = p.size * (0.4 + t * 0.6);
        if (p.star) {
          drawStar(p.x, p.y, s * 0.9, p.spin, p.color, t);
        } else {
          ctx.globalAlpha = t;
          ctx.drawImage(sprite, p.x - s, p.y - s, s * 2, s * 2);
          ctx.globalAlpha = t * 0.9;
          ctx.fillStyle = `rgb(${p.color})`;
          ctx.fillRect(p.x - 0.75, p.y - 0.75, 1.5, 1.5);
        }
      }
      ctx.globalAlpha = 1;
      raf = particles.length ? requestAnimationFrame(tick) : 0;
      if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
    }

    // Trail: a few sparks per move, scaled by speed. The wand tip is the cursor hotspot.
    let lx = 0;
    let ly = 0;
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      const d = Math.hypot(e.clientX - lx, e.clientY - ly);
      lx = e.clientX;
      ly = e.clientY;
      const n = Math.min(4, Math.floor(d / 9));
      if (n > 0) spawn(e.clientX, e.clientY, n, { spread: 0.9, up: 0.2, life: 0.8 });
    };
    const onDown = (e) => spawn(e.clientX, e.clientY, 22, { spread: 3.4, up: 1 });

    const unregister = registerSparkleEmitter((x, y, n, o) => spawn(x, y, n, o));
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('resize', resize);
    return () => {
      unregister();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', resize);
      document.documentElement.classList.remove('wand-cursor');
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[200]" />;
}
