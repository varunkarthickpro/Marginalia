/**
 * Open Library (openlibrary.org) — a free, open books database with no API key.
 * Called straight from the browser (it allows CORS), so it works on GitHub Pages too.
 */
const BASE = 'https://openlibrary.org';
const FIELDS = 'key,title,author_name,number_of_pages_median,cover_i,first_publish_year';
const COVER_CACHE_KEY = 'marginalia:covers:v1';

export const coverUrl = (coverId, size = 'M') =>
  coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : null;

/** Search the catalogue. Returns [{ olKey, title, author, totalPages, coverId, year }]. */
export async function searchBooks(query, { limit = 12, signal } = {}) {
  const q = query.trim();
  if (!q) return [];
  const res = await fetch(`${BASE}/search.json?q=${encodeURIComponent(q)}&limit=${limit}&fields=${FIELDS}`, { signal });
  if (!res.ok) throw new Error(`Open Library search failed (${res.status})`);
  const data = await res.json();
  return (data.docs ?? []).map((d) => ({
    olKey: d.key,
    title: d.title,
    author: (d.author_name ?? ['Unknown author']).slice(0, 2).join(' & '),
    totalPages: d.number_of_pages_median ?? null,
    coverId: d.cover_i ?? null,
    year: d.first_publish_year ?? null,
  }));
}

/* ---------- cover lookup for books that were added without one ---------- */
function readCache() {
  try {
    return JSON.parse(localStorage.getItem(COVER_CACHE_KEY)) ?? {};
  } catch {
    return {};
  }
}
function writeCache(cache) {
  try {
    localStorage.setItem(COVER_CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* ignore quota errors */
  }
}
const inflight = new Map();

/** Resolves an Open Library cover id for a book (cached per title+author; null if none). */
export async function findCoverId(book) {
  if (book.coverId) return book.coverId;
  const key = `${book.title}|${book.author}`.toLowerCase();
  const cache = readCache();
  if (key in cache) return cache[key];
  if (!inflight.has(key)) {
    const params = new URLSearchParams({ title: book.title, author: book.author.split('&')[0].trim(), limit: '1', fields: 'cover_i' });
    inflight.set(
      key,
      fetch(`${BASE}/search.json?${params}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const id = d?.docs?.[0]?.cover_i ?? null;
          const next = readCache();
          next[key] = id;
          writeCache(next);
          return id;
        })
        .catch(() => null)
        .finally(() => inflight.delete(key)),
    );
  }
  return inflight.get(key);
}
