/**
 * Spoiler-gating rules — the heart of Marginalia.
 *
 * Pure functions with no React or storage dependencies, so the exact same
 * logic can run in the browser (local mode) and on the server (REST mode).
 * In production the SERVER must apply this before returning notes, otherwise
 * locked note text would still travel over the wire.
 */
import { FLAG_THRESHOLD } from '../data/seed';

export const clampPct = (n) => Math.min(100, Math.max(0, Number(n) || 0));
export const roundPct = (n) => Math.round(clampPct(n) * 10) / 10; // one decimal place

/**
 * Splits a book's notes into what the viewer may see and what stays locked.
 *
 * Rules:
 *  1. The viewer's own notes (public or private journal) are always visible.
 *  2. Other people's PRIVATE notes are never visible.
 *  3. Other people's PUBLIC notes are visible only when
 *     note.progress_pct <= viewer's current progress_pct.
 *
 * Locked notes are never returned — only their count and the next unlock point.
 */
export function gateNotes(notes, viewerId, progressPct) {
  const progress = clampPct(progressPct);
  const visible = [];
  const lockedPcts = [];

  for (const note of notes) {
    if (note.userId === viewerId) {
      visible.push(note);
    } else if (note.visibility !== 'public') {
      continue;
    } else if (note.progress_pct <= progress) {
      visible.push(note);
    } else {
      lockedPcts.push(note.progress_pct);
    }
  }

  // Closest to the reader's current position first (highest pct ≤ progress),
  // then newest first for notes at the same position.
  visible.sort(
    (a, b) => b.progress_pct - a.progress_pct || new Date(b.createdAt) - new Date(a.createdAt),
  );

  return {
    visible: visible.map((n) => withFlagState(n, viewerId)),
    lockedCount: lockedPcts.length,
    nextUnlockAt: lockedPcts.length ? Math.min(...lockedPcts) : null,
  };
}

/** Adds derived flag fields so the UI never needs to know the raw flagger list. */
export function withFlagState(note, viewerId) {
  const flagCount = note.flaggedBy?.length ?? 0;
  return {
    ...note,
    flagCount,
    isFlaggedSpoiler: flagCount >= FLAG_THRESHOLD,
    flaggedByMe: viewerId ? note.flaggedBy?.includes(viewerId) : undefined,
  };
}
