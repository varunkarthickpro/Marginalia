/**
 * HTTP adapter — the same interface as localAdapter, backed by a REST API.
 * Enable it by setting VITE_API_URL (e.g. http://localhost:4000/api).
 * Endpoint contract: docs/API.md. Database schema: server/schema.sql.
 */
export function createHttpAdapter(baseUrl) {
  const base = baseUrl.replace(/\/$/, '');

  async function request(path, { method = 'GET', body } = {}) {
    const res = await fetch(`${base}${path}`, {
      method,
      credentials: 'include', // session cookie from your auth layer
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Request failed (${res.status})`);
    }
    return res.status === 204 ? null : res.json();
  }

  return {
    getSession: () => request('/session'),
    listBooks: () => request('/books'),
    createBook: (data) => request('/books', { method: 'POST', body: data }),
    setProgress: (bookId, pct) =>
      request(`/books/${bookId}/progress`, { method: 'PUT', body: { progress_pct: pct } }),
    listNotes: (bookId, pct) =>
      request(`/books/${bookId}/notes?progress=${encodeURIComponent(pct)}`),
    createNote: (bookId, data) => request(`/books/${bookId}/notes`, { method: 'POST', body: data }),
    toggleFlag: (noteId) => request(`/notes/${noteId}/flag`, { method: 'POST' }),
    getPrefs: () => request('/prefs'),
    updatePrefs: (patch) => request('/prefs', { method: 'PATCH', body: patch }),
    listReaders: () => request('/lounges/readers'),
    reset: async () => ({ ok: false }), // not available against a real server
  };
}
