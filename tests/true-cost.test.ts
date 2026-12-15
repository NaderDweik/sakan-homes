import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rentals, estimates, waterMonthly, commuteMonthly, trueCost, validate, WEEKS_PER_MONTH, CAR_PER_KM } from '../src/features/true-cost/logic';
import { listings } from '../src/site/content';

const base = { people: 2, fee: 60, heating: 20, mode: 'bus' as const, km: 0, days: 0, fare: 25 };

test('only rentals are offered', () => {
  const r = rentals();
  assert.ok(r.length > 0);
  assert.ok(r.every((l) => l.kind === 'rent'));
  assert.equal(r.length, listings.filter((l) => l.kind === 'rent').length);
});

test('estimates grow with size and with shared facilities', () => {
  const small = estimates({ ...listings[0], sqm: 60, amenities: [] });
  const big = estimates({ ...listings[0], sqm: 120, amenities: [] });
  const shared = estimates({ ...listings[0], sqm: 60, amenities: ['pool', 'gym'] });
  assert.ok(big.fee > small.fee);
  assert.ok(big.heating > small.heating);
  assert.equal(shared.fee - small.fee, 10);
  assert.equal(shared.heating, small.heating, 'heating ignores shared facilities');
});

test('water is a flat charge plus a little per person', () => {
  assert.equal(waterMonthly(1), 7);
  assert.equal(waterMonthly(4), 16);
  assert.ok(waterMonthly(8) > waterMonthly(1));
});

test('car commute counts a return trip on each working day', () => {
  const got = commuteMonthly('car', 10, 5, 0);
  assert.ok(Math.abs(got - 10 * 2 * 5 * WEEKS_PER_MONTH * CAR_PER_KM) < 1e-9);
  assert.equal(commuteMonthly('car', 0, 5, 0), 0);
});

test('taxi commute uses the fare per trip, bus uses the monthly pass', () => {
  assert.equal(commuteMonthly('taxi', 99, 5, 3), 3 * 2 * 5 * WEEKS_PER_MONTH);
  assert.equal(commuteMonthly('bus', 99, 99, 25), 25);
});

test('true cost adds every extra to the rent and reports the share', () => {
  const b = trueCost(500, base);
  assert.equal(b.rent, 500);
  assert.equal(b.water, 10);
  assert.equal(b.commute, 25);
  assert.equal(b.extra, 60 + 20 + 10 + 25);
  assert.equal(b.total, 500 + b.extra);
  assert.equal(b.extraPct, Math.round((115 / 500) * 100));
});

test('a rent of zero gives no percentage rather than dividing by zero', () => {
  assert.equal(trueCost(0, base).extraPct, 0);
});

test('every rental costs more than its advertised rent once bills are added', () => {
  for (const l of rentals()) {
    const e = estimates(l);
    const b = trueCost(l.price, { ...base, fee: e.fee, heating: e.heating });
    assert.ok(b.total > l.price, l.id);
  }
});

test('validate accepts good input, commas included, and ignores fields the commute does not use', () => {
  const v = validate({ people: '2', fee: '1,200', heating: '30', mode: 'bus', fare: '40', km: '', days: '' });
  assert.equal(v.ok, true);
  assert.equal(v.values?.fee, 1200);
  assert.equal(v.values?.fare, 40);
});

test('a blank km is only an error when the car is chosen', () => {
  const raw = { people: '1', fee: '0', heating: '0', fare: '3', days: '5', km: '', mode: 'taxi' };
  assert.equal(validate(raw).ok, true);
  const car = validate({ ...raw, mode: 'car', km: '' });
  assert.equal(car.ok, false);
  assert.equal(car.errors.km, true);
});

test('taxi needs a fare and days, and people must be a whole number', () => {
  const v = validate({ people: '2.5', fee: '10', heating: '10', mode: 'taxi', fare: '', days: '5' });
  assert.equal(v.ok, false);
  assert.equal(v.errors.people, true);
  assert.equal(v.errors.fare, true);
  assert.equal(v.errors.days, undefined);
});

test('out of range and negative values are rejected, and an unknown mode is an error', () => {
  assert.equal(validate({ people: '0', fee: '10', heating: '10', mode: 'bus', fare: '5' }).errors.people, true);
  assert.equal(validate({ people: '2', fee: '-5', heating: '10', mode: 'bus', fare: '5' }).errors.fee, true);
  assert.equal(validate({ people: '2', fee: '10', heating: '10', mode: 'train', fare: '5' }).errors.mode, true);
  assert.equal(validate({ people: '2', fee: '10', heating: '10', mode: 'car', km: '151', days: '5' }).errors.km, true);
});
