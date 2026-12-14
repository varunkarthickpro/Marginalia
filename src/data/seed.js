/**
 * Seed data for Marginalia.
 *
 * This mirrors the shape of the future PostgreSQL tables (see server/schema.sql):
 *   books    -> { id, title, author, totalPages, coverHue, tropes[] }
 *   notes    -> { id, bookId, userId, username, progress_pct, mood, text, visibility, flaggedBy[], createdAt }
 *   readers  -> { id, username, tropes[], bookId, progress, updatedAt }   (a view over users + reading_progress)
 *   progress -> { [bookId]: pct }                                         (the current user's reading_progress rows)
 *
 * Notes are deliberately spread across the whole book (10%, 25%, 42%, 68%, 85% …)
 * so dragging the slider from 0 → 100 unlocks them one by one.
 * Note text is written to be vague and original — no real plot details.
 */

/** The signed-in user. Swap for a real session from your auth provider later. */
export const CURRENT_USER = { id: 'u_me', username: 'you' };

/** Spoiler flags needed before a note is blurred for everyone. */
export const FLAG_THRESHOLD = 2;

export const MOODS = ['Plot Twist', 'Mind Blown', 'Slow Burn', 'Emotional'];

export const TROPES = [
  'Unreliable Narrator',
  'Cozy Sci-Fi',
  'Found Family',
  'Morally Grey Crew',
  'Atmospheric Mystery',
  'Lone Survivor',
  'Heist Plot',
  'Dark Academia',
];

const BOOKS = [
  {
    id: 'b_phm',
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    totalPages: 476,
    coverHue: 'amber',
    tropes: ['Cozy Sci-Fi', 'Lone Survivor', 'Found Family'],
  },
  {
    id: 'b_tsp',
    title: 'The Silent Patient',
    author: 'Alex Michaelides',
    totalPages: 336,
    coverHue: 'rose',
    tropes: ['Unreliable Narrator', 'Atmospheric Mystery'],
  },
  {
    id: 'b_pir',
    title: 'Piranesi',
    author: 'Susanna Clarke',
    totalPages: 272,
    coverHue: 'teal',
    tropes: ['Unreliable Narrator', 'Atmospheric Mystery', 'Lone Survivor'],
  },
  {
    id: 'b_soc',
    title: 'Six of Crows',
    author: 'Leigh Bardugo',
    totalPages: 465,
    coverHue: 'violet',
    tropes: ['Found Family', 'Morally Grey Crew', 'Heist Plot'],
  },
  // ── The wider library (page counts are typical paperback editions) ──
  ...[
    ['b_hobbit', 'The Hobbit', 'J.R.R. Tolkien', 310, ['Found Family'], 'emerald'],
    ['b_notw', 'The Name of the Wind', 'Patrick Rothfuss', 662, ['Unreliable Narrator'], 'oxblood'],
    ['b_mistborn', 'Mistborn: The Final Empire', 'Brandon Sanderson', 541, ['Heist Plot', 'Found Family'], 'slate'],
    ['b_nightcircus', 'The Night Circus', 'Erin Morgenstern', 387, ['Atmospheric Mystery'], 'slate'],
    ['b_circe', 'Circe', 'Madeline Miller', 393, ['Lone Survivor'], 'amber'],
    ['b_achilles', 'The Song of Achilles', 'Madeline Miller', 378, [], 'sky'],
    ['b_strange', 'Jonathan Strange & Mr Norrell', 'Susanna Clarke', 782, ['Atmospheric Mystery', 'Dark Academia'], 'oxblood'],
    ['b_earthsea', 'A Wizard of Earthsea', 'Ursula K. Le Guin', 183, ['Lone Survivor'], 'teal'],
    ['b_ocean', 'The Ocean at the End of the Lane', 'Neil Gaiman', 181, ['Unreliable Narrator'], 'sky'],
    ['b_omens', 'Good Omens', 'Terry Pratchett & Neil Gaiman', 412, ['Found Family'], 'rose'],
    ['b_addie', 'The Invisible Life of Addie LaRue', 'V.E. Schwab', 444, ['Lone Survivor'], 'violet'],
    ['b_cerulean', 'The House in the Cerulean Sea', 'TJ Klune', 394, ['Found Family', 'Cozy Sci-Fi'], 'teal'],
    ['b_psalm', 'A Psalm for the Wild-Built', 'Becky Chambers', 147, ['Cozy Sci-Fi'], 'emerald'],
    ['b_wayfarers', 'The Long Way to a Small, Angry Planet', 'Becky Chambers', 404, ['Cozy Sci-Fi', 'Found Family'], 'sky'],
    ['b_dune', 'Dune', 'Frank Herbert', 688, ['Morally Grey Crew'], 'amber'],
    ['b_martian', 'The Martian', 'Andy Weir', 369, ['Lone Survivor', 'Cozy Sci-Fi'], 'oxblood'],
    ['b_gonegirl', 'Gone Girl', 'Gillian Flynn', 422, ['Unreliable Narrator'], 'slate'],
    ['b_rebecca', 'Rebecca', 'Daphne du Maurier', 410, ['Unreliable Narrator', 'Atmospheric Mystery'], 'rose'],
    ['b_secrethistory', 'The Secret History', 'Donna Tartt', 559, ['Dark Academia', 'Unreliable Narrator'], 'slate'],
    ['b_ninthhouse', 'Ninth House', 'Leigh Bardugo', 458, ['Dark Academia'], 'emerald'],
    ['b_thursday', 'The Thursday Murder Club', 'Richard Osman', 382, ['Found Family'], 'amber'],
    ['b_pride', 'Pride and Prejudice', 'Jane Austen', 279, [], 'rose'],
    ['b_janeeyre', 'Jane Eyre', 'Charlotte Brontë', 507, ['Atmospheric Mystery'], 'oxblood'],
    ['b_frankenstein', 'Frankenstein', 'Mary Shelley', 280, ['Lone Survivor'], 'teal'],
    ['b_dorian', 'The Picture of Dorian Gray', 'Oscar Wilde', 254, ['Morally Grey Crew'], 'violet'],
    ['b_priory', 'The Priory of the Orange Tree', 'Samantha Shannon', 848, ['Found Family'], 'amber'],
  ].map(([id, title, author, totalPages, tropes, coverHue]) => ({ id, title, author, totalPages, tropes, coverHue })),
];

/* Compact note rows: [bookId, username, progress_pct, mood, text, flagCount, hoursAgo] */
const NOTE_ROWS = [
  // ── Project Hail Mary ──────────────────────────────────────────────
  ['b_phm', 'orbitalnora', 3, 'Slow Burn', 'Waking up with zero memory is such a strong hook. Already desperate to know who this guy is.', 0, 70],
  ['b_phm', 'quietquasar', 10, 'Mind Blown', 'The science-teacher voice makes the physics genuinely fun. Paused to look up one of the experiments.', 0, 55],
  ['b_phm', 'lin.reads', 18, 'Slow Burn', 'Love how each flashback answers one question and quietly opens two more.', 0, 40],
  ['b_phm', 'marcopages', 25, 'Plot Twist', 'Did NOT see that reveal coming. Went back and reread the last chapter immediately.', 0, 33],
  ['b_phm', 'tea_and_tomes', 31, 'Emotional', 'Unexpectedly tender for a book that is mostly about space chemistry.', 0, 30],
  ['b_phm', 'orbitalnora', 42, 'Mind Blown', 'The problem-solving in this stretch is the most creative I have read in years. Pure joy.', 0, 26],
  ['b_phm', 'devika_k', 50, 'Slow Burn', 'Middle section is heavy on engineering. If that is not your thing, push through — it pays off.', 1, 20],
  ['b_phm', 'lin.reads', 57, 'Emotional', 'I have a new favorite fictional friendship. That is all I will say.', 0, 18],
  ['b_phm', 'spoilerhound', 68, 'Plot Twist', 'What he learns about himself here reframes every single flashback so far. Wow.', 2, 12],
  ['b_phm', 'quietquasar', 74, 'Mind Blown', 'The stakes just quietly doubled and I audibly gasped on the train.', 0, 9],
  ['b_phm', 'tea_and_tomes', 85, 'Emotional', 'Had to put it down and go for a walk. Not ready for this to end.', 0, 6],
  ['b_phm', 'marcopages', 93, 'Plot Twist', 'That choice. THAT CHOICE. Still processing.', 0, 3],
  ['b_phm', 'devika_k', 100, 'Emotional', 'Perfect ending. Closed the book and sat there smiling for ten minutes.', 0, 1],

  // ── The Silent Patient ─────────────────────────────────────────────
  ['b_tsp', 'noirnoor', 10, 'Slow Burn', 'Clinical, cold opening — but the tension is already crawling up my spine.', 0, 80],
  ['b_tsp', 'kai_annotates', 22, 'Mind Blown', 'The diary entries are doing so much work. I do not trust anyone in this book.', 0, 60],
  ['b_tsp', 'pageturner.ash', 35, 'Slow Burn', 'Feels like every chapter ends half a sentence too early. On purpose, I think.', 0, 44],
  ['b_tsp', 'noirnoor', 48, 'Emotional', 'This section about grief hit way harder than I expected from a thriller.', 0, 30],
  ['b_tsp', 'kai_annotates', 60, 'Plot Twist', 'Okay, the narrator just did something that made me sit straight up.', 1, 20],
  ['b_tsp', 'spoilerhound', 77, 'Plot Twist', 'Go back and check the dates on the earlier chapters. Trust me.', 2, 10],
  ['b_tsp', 'pageturner.ash', 92, 'Mind Blown', 'I need to restart this immediately with new eyes.', 0, 4],

  // ── Piranesi ───────────────────────────────────────────────────────
  ['b_pir', 'mossandmarble', 8, 'Slow Burn', 'The prose is like walking through a cathedral at dawn. Reading slowly on purpose.', 0, 90],
  ['b_pir', 'kai_annotates', 25, 'Mind Blown', 'The way the narrator catalogues everything is oddly soothing. And slightly unsettling.', 0, 70],
  ['b_pir', 'lin.reads', 40, 'Plot Twist', 'A tiny detail in the journal just changed how I read everything before it.', 0, 50],
  ['b_pir', 'mossandmarble', 55, 'Emotional', 'Such a gentle, kind main character. I want to protect him at all costs.', 0, 35],
  ['b_pir', 'noirnoor', 70, 'Plot Twist', 'The pieces are clicking together and my heart is sinking a little.', 1, 22],
  ['b_pir', 'tea_and_tomes', 88, 'Emotional', 'Quietly devastating and hopeful at the same time. How?', 0, 8],

  // ── Six of Crows ───────────────────────────────────────────────────
  ['b_soc', 'heistheart', 10, 'Slow Burn', 'Lots of setup and a big cast, but every character already has a distinct voice.', 0, 100],
  ['b_soc', 'devika_k', 25, 'Mind Blown', 'The planning chapters are so satisfying. I love a crew that knows what it is doing.', 0, 75],
  ['b_soc', 'pageturner.ash', 42, 'Emotional', 'This backstory chapter broke me a little. Everyone in this crew deserves a nap.', 0, 52],
  ['b_soc', 'heistheart', 68, 'Plot Twist', 'The plan within the plan!! I should have known.', 2, 28],
  ['b_soc', 'marcopages', 85, 'Emotional', 'The found-family energy in this stretch is unreal. Group hug, please.', 0, 14],
  ['b_soc', 'devika_k', 95, 'Plot Twist', 'That last-act turn has me ordering the sequel right now.', 0, 2],
];

/** Usernames used to fake "who flagged" so flag counts survive a reload. */
const FLAGGERS = ['u_flag_a', 'u_flag_b', 'u_flag_c'];

const READERS = [
  { username: 'orbitalnora', tropes: ['Cozy Sci-Fi', 'Lone Survivor'], bookId: 'b_phm', progress: 46, hoursAgo: 1 },
  { username: 'quietquasar', tropes: ['Cozy Sci-Fi', 'Found Family'], bookId: 'b_phm', progress: 78, hoursAgo: 3 },
  { username: 'lin.reads', tropes: ['Unreliable Narrator', 'Cozy Sci-Fi'], bookId: 'b_pir', progress: 44, hoursAgo: 2 },
  { username: 'marcopages', tropes: ['Found Family', 'Heist Plot'], bookId: 'b_soc', progress: 88, hoursAgo: 5 },
  { username: 'tea_and_tomes', tropes: ['Cozy Sci-Fi', 'Atmospheric Mystery', 'Found Family'], bookId: 'b_pir', progress: 91, hoursAgo: 8 },
  { username: 'devika_k', tropes: ['Morally Grey Crew', 'Heist Plot', 'Found Family'], bookId: 'b_soc', progress: 61, hoursAgo: 1 },
  { username: 'noirnoor', tropes: ['Unreliable Narrator', 'Atmospheric Mystery', 'Dark Academia'], bookId: 'b_tsp', progress: 52, hoursAgo: 4 },
  { username: 'kai_annotates', tropes: ['Unreliable Narrator', 'Dark Academia'], bookId: 'b_tsp', progress: 63, hoursAgo: 6 },
  { username: 'pageturner.ash', tropes: ['Unreliable Narrator', 'Morally Grey Crew'], bookId: 'b_tsp', progress: 95, hoursAgo: 12 },
  { username: 'mossandmarble', tropes: ['Atmospheric Mystery', 'Lone Survivor'], bookId: 'b_pir', progress: 58, hoursAgo: 9 },
  { username: 'heistheart', tropes: ['Heist Plot', 'Morally Grey Crew', 'Found Family'], bookId: 'b_soc', progress: 71, hoursAgo: 2 },
  { username: 'stellar.sam', tropes: ['Cozy Sci-Fi', 'Lone Survivor'], bookId: 'b_phm', progress: 12, hoursAgo: 0.5 },
  { username: 'gothgardener', tropes: ['Dark Academia', 'Atmospheric Mystery'], bookId: 'b_pir', progress: 19, hoursAgo: 20 },
];

const hoursAgoIso = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

/** Builds a fresh database snapshot. Timestamps are relative to "now". */
export function buildSeed() {
  const userIdFor = (name) => `u_${name.replace(/[^a-z0-9]/gi, '')}`;

  const notes = NOTE_ROWS.map(([bookId, username, pct, mood, text, flags, h], i) => ({
    id: `n_seed_${i + 1}`,
    bookId,
    userId: userIdFor(username),
    username,
    progress_pct: pct,
    mood,
    text,
    visibility: 'public',
    flaggedBy: FLAGGERS.slice(0, flags),
    createdAt: hoursAgoIso(h),
  }));

  // One private journal entry by the current user, to show the Public/Private split.
  notes.push({
    id: 'n_seed_me_1',
    bookId: 'b_phm',
    userId: CURRENT_USER.id,
    username: CURRENT_USER.username,
    progress_pct: 6,
    mood: 'Slow Burn',
    text: 'Started on the bus this morning. Hooked within ten pages — reminder to myself: slow down and enjoy it.',
    visibility: 'private',
    flaggedBy: [],
    createdAt: hoursAgoIso(22),
  });

  const readers = READERS.map((r) => ({
    id: userIdFor(r.username),
    username: r.username,
    tropes: r.tropes,
    bookId: r.bookId,
    progress: r.progress,
    updatedAt: hoursAgoIso(r.hoursAgo),
  }));

  return {
    version: 1,
    books: BOOKS.map((b) => ({ ...b, createdAt: hoursAgoIso(24 * 30) })),
    notes,
    readers,
    // Current user's reading progress per book. Project Hail Mary starts at 20%
    // so you immediately see a few unlocked notes and a "locked ahead" banner.
    progress: { b_phm: 20, b_tsp: 0, b_pir: 33, b_soc: 0 },
    prefs: { selectedBookId: 'b_phm', myTropes: ['Cozy Sci-Fi'] },
  };
}
