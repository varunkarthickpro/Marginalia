import { useEffect, useRef, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { useLenis } from 'lenis/react';
import { gsap, prefersReducedMotion } from '../lib/motion';

/** Modal form to add a book manually (title, author, total pages). */
export default function AddBookModal({ initialTitle = '', onClose, onSubmit }) {
  const [form, setForm] = useState({ title: initialTitle, author: '', totalPages: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const firstField = useRef(null);
  const panelRef = useRef(null);
  const lenis = useLenis();

  // Freeze the smooth-scrolling page while the dialog is open, and pop the dialog in.
  useEffect(() => {
    lenis?.stop();
    if (!prefersReducedMotion()) {
      gsap.fromTo(panelRef.current, { y: 30, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' });
    }
    return () => lenis?.start();
  }, [lenis]);

  useEffect(() => {
    firstField.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit({ ...form, totalPages: Number(form.totalPages) });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const field =
    'mt-1 w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-paper placeholder:text-stone-600 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onMouseDown={onClose} data-lenis-prevent>
      <form
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-book-title"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400/10 text-amber-300">
              <BookOpen className="h-5 w-5" />
            </span>
            <h3 id="add-book-title" className="font-serif text-xl text-paper">Add a book</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-stone-500 hover:text-paper" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-medium uppercase tracking-wider text-stone-400">
            Title
            <input ref={firstField} required value={form.title} onChange={update('title')} placeholder="e.g. The Left Hand of Darkness" className={field} />
          </label>
          <label className="block text-xs font-medium uppercase tracking-wider text-stone-400">
            Author
            <input required value={form.author} onChange={update('author')} placeholder="e.g. Ursula K. Le Guin" className={field} />
          </label>
          <label className="block text-xs font-medium uppercase tracking-wider text-stone-400">
            Total pages
            <input required type="number" min="1" max="20000" value={form.totalPages} onChange={update('totalPages')} placeholder="304" className={field} />
          </label>
        </div>

        {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-stone-300 hover:bg-ink-800">Cancel</button>
          <button disabled={saving} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-amber-300 disabled:opacity-60">
            {saving ? 'Adding…' : 'Add to shelf'}
          </button>
        </div>
      </form>
    </div>
  );
}
