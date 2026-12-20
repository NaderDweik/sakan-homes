import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assess, assessAll, cleanDirection, levelFor, SUN_HOURS, DIRECTIONS, ROOMS, WANTED, HOT_SUMMER_HOURS } from '../src/features/sun-exposure/logic';

test('every direction has a value for each season and no hours are negative or above a full day', () => {
  for (const d of DIRECTIONS) {
    for (const v of Object.values(SUN_HOURS[d])) assert.ok(v >= 0 && v <= 12, `${d} ${v}`);
  }
});

test('a south window gets more winter sun than a north window, and north gets the least', () => {
  assert.ok(SUN_HOURS.S.winter > SUN_HOURS.N.winter);
  for (const d of DIRECTIONS) assert.ok(SUN_HOURS.N.winter <= SUN_HOURS[d].winter, d);
});

test('west and east windows are hotter in summer than the north side', () => {
  assert.ok(SUN_HOURS.W.summer >= HOT_SUMMER_HOURS);
  assert.ok(SUN_HOURS.E.summer >= HOT_SUMMER_HOURS);
  assert.ok(SUN_HOURS.N.summer < HOT_SUMMER_HOURS);
});

test('levels step at the wanted hours and at half of them', () => {
  assert.equal(levelFor(5, 5), 'good');
  assert.equal(levelFor(4, 5), 'some');
  assert.equal(levelFor(2.5, 5), 'some');
  assert.equal(levelFor(2, 5), 'little');
  assert.equal(levelFor(0, 0), 'good');
});

test('a living room facing south is bright in winter and not flagged hot', () => {
  const r = assess('living', 'S');
  assert.equal(r.winter, 'good');
  assert.equal(r.hot, false);
});

test('a living room facing west is flagged for summer shading', () => {
  assert.equal(assess('living', 'W').hot, true);
});

test('a bedroom facing north is dim in winter', () => {
  assert.equal(assess('bed1', 'N').winter, 'little');
});

test('the same window gets a looser winter target when the room needs less light', () => {
  assert.ok(WANTED.living > WANTED.bed1);
});

test('bad facings fall back to the default for that room', () => {
  const defaults = { living: 'S', kitchen: 'E', bed1: 'NE', bed2: 'NW' } as const;
  const all = assessAll({ living: 'sideways', kitchen: 'W' }, { ...defaults });
  assert.equal(all.find((r) => r.room === 'living')?.direction, 'S');
  assert.equal(all.find((r) => r.room === 'kitchen')?.direction, 'W');
  assert.equal(all.length, ROOMS.length);
});

test('cleanDirection accepts only the eight compass points', () => {
  assert.equal(cleanDirection('SE'), 'SE');
  assert.equal(cleanDirection('se'), null);
  assert.equal(cleanDirection(3), null);
  assert.equal(cleanDirection(null), null);
});

test('at 32 N a north window gets no direct winter or equinox sun, and the sun is far south of it', () => {
  assert.equal(SUN_HOURS.N.winter, 0);
  assert.equal(SUN_HOURS.N.mid, 0);
  assert.ok(SUN_HOURS.NE.winter <= 1 && SUN_HOURS.NW.winter <= 1);
});

test('south gets the most winter sun but less in summer than in winter, while east and west get more in summer than winter', () => {
  for (const d of DIRECTIONS) assert.ok(SUN_HOURS.S.winter >= SUN_HOURS[d].winter, d);
  assert.ok(SUN_HOURS.S.summer < SUN_HOURS.S.winter);
  assert.ok(SUN_HOURS.E.summer > SUN_HOURS.E.winter);
  assert.ok(SUN_HOURS.W.summer > SUN_HOURS.W.winter);
});

test('east and west mirror each other, as do the north-east and north-west and the two southern diagonals', () => {
  for (const s of ['winter', 'mid', 'summer'] as const) {
    assert.equal(SUN_HOURS.E[s], SUN_HOURS.W[s]);
    assert.equal(SUN_HOURS.NE[s], SUN_HOURS.NW[s]);
    assert.equal(SUN_HOURS.SE[s], SUN_HOURS.SW[s]);
  }
});
