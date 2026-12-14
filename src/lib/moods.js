import { Flame, Heart, Shuffle, Zap } from 'lucide-react';

/** Visual config for each mood tag. Keys must match MOODS in data/seed.js. */
export const MOOD_STYLES = {
  'Plot Twist': { icon: Shuffle, chip: 'bg-violet-500/10 text-violet-300 ring-violet-400/25' },
  'Mind Blown': { icon: Zap, chip: 'bg-sky-500/10 text-sky-300 ring-sky-400/25' },
  'Slow Burn': { icon: Flame, chip: 'bg-orange-500/10 text-orange-300 ring-orange-400/25' },
  Emotional: { icon: Heart, chip: 'bg-rose-500/10 text-rose-300 ring-rose-400/25' },
};

export const moodStyle = (mood) =>
  MOOD_STYLES[mood] ?? { icon: Zap, chip: 'bg-stone-500/10 text-stone-300 ring-stone-400/25' };
