import { test } from 'node:test';
import assert from 'node:assert/strict';
import { areas, listings } from '../src/site/content';
import { cleanCommute, kmBetween, minutesBetween, rankByCommute, type Mode } from '../src/features/commute-finder/logic';

test('distance is symmetric, zero to the same area, and the farthest areas are far apart', () => {
  assert.equal(kmBetween('abdoun', 'abdoun'), 0);
  assert.ok(Math.abs(kmBetween('abdoun', 'deir') - kmBetween('deir', 'abdoun')) < 1e-9);
  const pairs = areas.flatMap((a) => areas.map((b) => kmBetween(a.id, b.id)));
  assert.ok(Math.max(...pairs) < 15, 'Amman areas are within about 15 km of each other');
  assert.ok(kmBetween('abdoun', 'rabieh') > 3);
});

test('the same area takes the minimum time, and a bus is slower than a car for the same trip', () => {
  assert.equal(minutesBetween('jabal', 'jabal', 'car'), 5);
  for (const a of areas) {
    for (const b of areas) {
      if (a.id === b.id) continue;
      assert.ok(minutesBetween(a.id, b.id, 'bus') >= minutesBetween(a.id, b.id, 'car'));
    }
  }
});

test('flats are ranked shortest time first, with cheaper flats first on a tie', () => {
  const work = 'abdoun';
  for (const mode of ['car', 'bus'] as Mode[]) {
    const ranked = rankByCommute(work, mode);
    assert.equal(ranked.length, listings.length);
    for (let i = 1; i < ranked.length; i++) {
      const a = ranked[i - 1];
      const b = ranked[i];
      assert.ok(a.minutes <= b.minutes);
      if (a.minutes === b.minutes) assert.ok(a.listing.price <= b.listing.price);
    }
  }
});

test('a flat in the work area is the quickest by car', () => {
  const ranked = rankByCommute('sweifieh', 'car');
  const best = ranked[0];
  assert.equal(best.listing.area, 'sweifieh');
});

test('saved commute data keeps only a real area and a known mode', () => {
  assert.deepEqual(cleanCommute({ work: 'khalda', mode: 'bus' }), { work: 'khalda', mode: 'bus' });
  assert.equal(cleanCommute({ work: 'atlantis', mode: 'bus' }), null);
  assert.equal(cleanCommute({ work: 'khalda', mode: 'helicopter' }), null);
  assert.equal(cleanCommute(null), null);
  assert.equal(cleanCommute('khalda'), null);
});
