/**
 * API tests against a real PostgreSQL database.
 *   DATABASE_URL=postgres://… npm run test:api
 * WARNING: resets the database to the demo seed.
 */
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { createPool } from '../db.js';
import { setupDatabase } from '../setup.js';

let pool, server, base;

async function call(path, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null), headers: res.headers };
}

before(async () => {
  pool = createPool(process.env.TEST_DATABASE_URL || process.env.DATABASE_URL);
  await setupDatabase(pool);
  server = createApp(pool).listen(0);
  base = `http://localhost:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await pool.end();
});

describe('spoiler gating', () => {
  test('at 20% only notes at or below 20% from others are visible', async () => {
    const { body } = await call('/books/b_phm/notes?progress=20');
    const others = body.visible.filter((n) => n.userId !== 'u_me');
    assert.ok(others.every((n) => n.progress_pct <= 20));
    assert.deepEqual(others.map((n) => n.progress_pct), [18, 10, 3]);
    assert.equal(body.lockedCount, 10);
    assert.equal(body.nextUnlockAt, 25);
  });

  test('locked note text never appears in the response', async () => {
    const { body } = await call('/books/b_phm/notes?progress=20');
    assert.ok(!JSON.stringify(body).includes('THAT CHOICE'));
  });

  test('0% → only my own private journal note; 100% → everything', async () => {
    const zero = await call('/books/b_phm/notes?progress=0');
    assert.deepEqual(zero.body.visible.map((n) => n.userId), ['u_me']);
    assert.equal(zero.body.lockedCount, 13);
    const full = await call('/books/b_phm/notes?progress=100');
    assert.equal(full.body.visible.length, 14);
    assert.equal(full.body.lockedCount, 0);
    assert.equal(full.body.nextUnlockAt, null);
  });

  test('sorted closest-to-progress first', async () => {
    const { body } = await call('/books/b_phm/notes?progress=70');
    const pcts = body.visible.map((n) => n.progress_pct);
    assert.deepEqual(pcts, [...pcts].sort((a, b) => b - a));
  });

  test('note with 2 flags is marked as a spoiler', async () => {
    const { body } = await call('/books/b_phm/notes?progress=70');
    const flagged = body.visible.find((n) => n.progress_pct === 68);
    assert.equal(flagged.flagCount, 2);
    assert.equal(flagged.isFlaggedSpoiler, true);
  });

  test('without ?progress the stored progress is used', async () => {
    await call('/books/b_phm/progress', { method: 'PUT', body: { progress_pct: 42 } });
    const { body } = await call('/books/b_phm/notes');
    assert.equal(body.nextUnlockAt, 50);
  });
});

describe('notes, flags and privacy', () => {
  test('a private note is visible to its author but never to another reader', async () => {
    const posted = await call('/books/b_soc/notes', {
      method: 'POST',
      body: { text: 'Secret thought at the start.', mood: 'Emotional', visibility: 'private', progressPct: 5 },
    });
    assert.equal(posted.status, 201);
    assert.equal(posted.body.progress_pct, 5);

    const anusha = await call('/session', { method: 'POST', body: { username: 'anusha_test' } });
    const cookie = anusha.headers.get('set-cookie').split(';')[0];
    const theirs = await call('/books/b_soc/notes?progress=100', { cookie });
    assert.ok(!theirs.body.visible.some((n) => n.id === posted.body.id));
  });

  test('a public note unlocks for another reader only once they pass it', async () => {
    const posted = await call('/books/b_tsp/notes', {
      method: 'POST',
      body: { text: 'Halfway and hooked.', mood: 'Slow Burn', visibility: 'public', progressPct: 50 },
    });
    const { headers } = await call('/session', { method: 'POST', body: { username: 'second_reader' } });
    const cookie = headers.get('set-cookie').split(';')[0];
    const before = await call('/books/b_tsp/notes?progress=49.9', { cookie });
    assert.ok(!before.body.visible.some((n) => n.id === posted.body.id));
    const after = await call('/books/b_tsp/notes?progress=50', { cookie });
    assert.ok(after.body.visible.some((n) => n.id === posted.body.id));
  });

  test('flag toggles on and off; own notes cannot be flagged', async () => {
    const on = await call('/notes/n_seed_1/flag', { method: 'POST' });
    assert.equal(on.body.flaggedByMe, true);
    assert.equal(on.body.flagCount, 1);
    const off = await call('/notes/n_seed_1/flag', { method: 'POST' });
    assert.equal(off.body.flagCount, 0);
    const own = await call('/notes/n_seed_me_1/flag', { method: 'POST' });
    assert.equal(own.status, 400);
  });

  test('validation: 281 characters and bad mood are rejected', async () => {
    const long = await call('/books/b_phm/notes', { method: 'POST', body: { text: 'x'.repeat(281), mood: 'Emotional' } });
    assert.equal(long.status, 400);
    const mood = await call('/books/b_phm/notes', { method: 'POST', body: { text: 'hi', mood: 'Angry' } });
    assert.equal(mood.status, 400);
    const pct = await call('/books/b_phm/progress', { method: 'PUT', body: { progress_pct: 140 } });
    assert.equal(pct.status, 400);
  });
});

describe('books, prefs and lounges', () => {
  test('add a book and it appears with 0% progress', async () => {
    const created = await call('/books', { method: 'POST', body: { title: 'Dune', author: 'Frank Herbert', totalPages: 688 } });
    assert.equal(created.status, 201);
    const { body } = await call('/books');
    const dune = body.find((b) => b.id === created.body.id);
    assert.equal(dune.myProgress, 0);
  });

  test('joining a lounge puts me in the readers list', async () => {
    await call('/prefs', { method: 'PATCH', body: { myTropes: ['Heist Plot'], selectedBookId: 'b_soc' } });
    const { body } = await call('/lounges/readers');
    const me = body.find((r) => r.isMe);
    assert.deepEqual(me.tropes, ['Heist Plot']);
    assert.equal(me.book.title, 'Six of Crows');
    assert.ok(body.filter((r) => r.tropes.includes('Heist Plot')).length >= 3);
  });
});
