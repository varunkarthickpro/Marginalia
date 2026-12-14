/** "3h ago", "2d ago" … */
export function timeAgo(iso) {
  const secs = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return 'just now';
  const mins = secs / 60;
  if (mins < 60) return `${Math.floor(mins)}m ago`;
  const hrs = mins / 60;
  if (hrs < 24) return `${Math.floor(hrs)}h ago`;
  const days = hrs / 24;
  if (days < 30) return `${Math.floor(days)}d ago`;
  return new Date(iso).toLocaleDateString();
}

/** 42 -> "42%", 33.4 -> "33.4%" */
export const fmtPct = (n) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;

/** Deterministic colour for avatars based on a username. */
const AVATAR_COLORS = [
  'bg-amber-500/20 text-amber-200',
  'bg-sky-500/20 text-sky-200',
  'bg-emerald-500/20 text-emerald-200',
  'bg-rose-500/20 text-rose-200',
  'bg-violet-500/20 text-violet-200',
  'bg-teal-500/20 text-teal-200',
];
export function avatarColor(name = '') {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
