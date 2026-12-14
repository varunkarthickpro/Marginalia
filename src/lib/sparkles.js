/**
 * Tiny pub/sub so anything (cursor, flying book, logo) can cast sparkles
 * onto the single full-screen canvas owned by <MagicCursor />.
 */
let emitter = null;

export function registerSparkleEmitter(fn) {
  emitter = fn;
  return () => {
    if (emitter === fn) emitter = null;
  };
}

/** Burst of `count` sparkles at viewport point (x, y). */
export function castSparkles(x, y, count = 20, opts = {}) {
  emitter?.(x, y, count, opts);
}
