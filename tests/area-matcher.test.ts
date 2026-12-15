import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FACTORS, AREA_SCORES, clampLevel, matchAreas, readPriorities, type Priorities } from '../src/features/area-matcher/logic';
import { areas } from '../src/site/content';

const none: Priorities = { value: 0, quiet: 0, green: 0, lively: 0, walk: 0, family: 0 };
const only = (over: Partial<Priorities>): Priorities => ({ ...none, ...over });

test('every area has a rating for every factor, between 0 and 5', () => {
  for (const a of areas) {
    const sc = AREA_SCORES[a.id];
    assert.ok(sc, `missing profile for ${a.id}`);
    for (const f of FACTORS) assert.ok(sc[f] >= 0 && sc[f] <= 5, `${a.id}.${f}`);
  }
});

test('no priorities means no ranking', () => {
  assert.deepEqual(matchAreas(none), []);
});

test('quiet and green priorities put Dabouq first with a full score', () => {
  const [top] = matchAreas(only({ quiet: 3, green: 3 }));
  assert.equal(top.id, 'dabouq');
  assert.equal(top.score, 100);
  assert.deepEqual(top.reasons, ['quiet', 'green']);
});

test('a single priority ranks the area that is strongest on it first', () => {
  assert.equal(matchAreas(only({ lively: 3 }))[0].id, 'sweifieh');
});

test('every ranked area is listed once, sorted by score, scores within 0 to 100', () => {
  const combos: Priorities[] = [];
  for (let mask = 1; mask < 1 << FACTORS.length; mask++) {
    combos.push(Object.fromEntries(FACTORS.map((f, i) => [f, mask & (1 << i) ? 3 : 0])) as Priorities);
  }
  for (const p of combos) {
    const ranked = matchAreas(p);
    assert.equal(ranked.length, areas.length);
    assert.equal(new Set(ranked.map((r) => r.id)).size, areas.length);
    for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].score >= ranked[i].score);
    for (const r of ranked) assert.ok(r.score >= 0 && r.score <= 100);
  }
});

test('reasons only name priorities the user set and the area is strong on', () => {
  const p = only({ walk: 2, family: 0, value: 3 });
  for (const r of matchAreas(p)) {
    for (const f of r.reasons) {
      assert.ok(p[f] > 0, `${r.id} gives a reason for an unset priority ${f}`);
      assert.ok(AREA_SCORES[r.id][f] >= 4, `${r.id} is not strong on ${f}`);
    }
    assert.ok(r.reasons.length <= 2);
  }
});

test('clampLevel keeps input inside 0 to 3 and treats junk as 0', () => {
  assert.equal(clampLevel('7'), 3);
  assert.equal(clampLevel(-1), 0);
  assert.equal(clampLevel('x'), 0);
  assert.equal(clampLevel(undefined), 0);
  assert.equal(clampLevel(2.6), 3);
  assert.equal(clampLevel('2'), 2);
});

test('readPriorities fills missing and bad form values with 0', () => {
  const p = readPriorities({ quiet: '3', green: 'nope', walk: '9' });
  assert.equal(p.quiet, 3);
  assert.equal(p.green, 0);
  assert.equal(p.walk, 3);
  assert.equal(p.family, 0);
});
