import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barShares, buildRecap, sampleRecap, yearChoices } from '../src/features/home-hunt-recap/logic';
import { en, ar } from '../src/features/home-hunt-recap/strings';

const areaOf = { 'sh-1': 'abdoun', 'sh-2': 'abdoun', 'sh-3': 'jabal', 'sh-4': 'sweifieh' };

test('the card counts only the chosen year, and only real dates', () => {
  const viewings = [
    { propertyId: 'sh-1', day: '2026-03-02' },
    { propertyId: 'sh-2', day: '2026-12-30' },
    { propertyId: 'sh-3', day: '2025-06-14' },
    { propertyId: 'sh-4', day: '2026-02-31x' },
    { propertyId: 'sh-4', day: '26-05-01' },
  ];
  const r = buildRecap(2026, viewings, [], areaOf);
  assert.equal(r.viewings, 2);
  assert.deepEqual(r.areas, [{ id: 'abdoun', count: 2 }]);
  assert.equal(buildRecap(2025, viewings, [], areaOf).viewings, 1);
});

test('a property that no longer exists is left out of areas but still a viewing', () => {
  const r = buildRecap(2026, [{ propertyId: 'gone', day: '2026-01-05' }], [], areaOf);
  assert.equal(r.viewings, 1);
  assert.deepEqual(r.areas, []);
});

test('kept flats are counted once each, and only known ones count', () => {
  const r = buildRecap(2026, [], ['sh-1', 'sh-1', 'sh-3', 'constructor', 'nope'], areaOf);
  assert.equal(r.kept, 2);
});

test('areas sort by visits, then by name, so the card is stable', () => {
  const viewings = [
    { propertyId: 'sh-3', day: '2026-01-01' },
    { propertyId: 'sh-4', day: '2026-01-02' },
    { propertyId: 'sh-1', day: '2026-01-03' },
  ];
  const r = buildRecap(2026, viewings, [], areaOf);
  assert.deepEqual(r.areas.map((a) => a.id), ['abdoun', 'jabal', 'sweifieh']);
});

test('with nothing of the visitor\'s own the card is a labelled sample, and real data turns it off', () => {
  assert.equal(buildRecap(2026, [], [], areaOf).sample, true);
  assert.equal(buildRecap(2026, [], ['sh-1'], areaOf).sample, false);
  assert.equal(buildRecap(2026, [{ propertyId: 'sh-1', day: '2026-01-01' }], [], areaOf).sample, false);
  assert.equal(sampleRecap(2025).sample, true);
  assert.equal(sampleRecap(2025).year, 2025);
});

test('the two years offered are this year and the one before, read from the given date', () => {
  assert.deepEqual(yearChoices(new Date(2026, 11, 15)), [2026, 2025]);
  assert.deepEqual(yearChoices(new Date(2027, 0, 1)), [2027, 2026]);
});

test('bars scale to the busiest area, and an empty list gives no bars', () => {
  assert.deepEqual(barShares([{ count: 4 }, { count: 2 }, { count: 1 }]), [1, 0.5, 0.25]);
  assert.deepEqual(barShares([]), []);
});

test('the card never carries names, phones or notes: only the year, counts and area ids are built', () => {
  const r = buildRecap(2026, [{ propertyId: 'sh-1', day: '2026-01-01' }], ['sh-1'], areaOf);
  assert.deepEqual(Object.keys(r).sort(), ['areas', 'kept', 'sample', 'viewings', 'year']);
});

test('Arabic and English have the same keys, and no copy uses an em dash', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.ok(!JSON.stringify(en).includes('—'));
  assert.ok(!JSON.stringify(ar).includes('—'));
});

test('viewings booked for later and flats saved without a date do not fill a past year', () => {
  const viewings = [{ propertyId: 'sh-1', day: '2026-03-02' }, { propertyId: 'sh-2', day: '2026-12-30' }];
  const now = buildRecap(2026, viewings, ['sh-1'], areaOf, { thisYear: 2026, today: '2026-12-15' });
  assert.equal(now.viewings, 1);
  assert.equal(now.kept, 1);
  const before = buildRecap(2025, [], ['sh-1'], areaOf, { thisYear: 2026, today: '2026-12-15' });
  assert.equal(before.kept, 0);
  assert.equal(before.sample, true);
});
