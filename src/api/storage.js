/**
 * Tiny localStorage "database". Everything is stored under one versioned key.
 * Bump STORAGE_KEY when the seed shape changes so old browsers re-seed.
 */
import { buildSeed } from '../data/seed';

const STORAGE_KEY = 'marginalia:v2'; // v2: bigger library + Open Library cover ids

export function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* corrupted or unavailable storage — fall through to a fresh seed */
  }
  const db = buildSeed();
  saveDb(db);
  return db;
}

export function saveDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* private mode / quota — the app still works in memory for this session */
  }
}

export function resetDb() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  return loadDb();
}
