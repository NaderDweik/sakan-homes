import { test } from 'node:test';
import assert from 'node:assert/strict';
import { series, breakEven, balanceAfter, monthlyPayment, validate, MAX_YEARS, type RvbInputs } from '../src/features/rent-vs-buy/logic';

const base: RvbInputs = {
  price: 120000, downPct: 20, rate: 7.9, term: 25, closingPct: 4, upkeepPct: 1, sellPct: 3,
  appreciation: 3, rent: 600, rentGrowth: 3, returnPct: 5,
};

test('monthly payment matches the annuity formula and is exact at 0 percent', () => {
  assert.ok(Math.abs(monthlyPayment(96000, 0, 25) - 96000 / 300) < 1e-9);
  const m = monthlyPayment(100000, 6, 20);
  assert.ok(Math.abs(m - 716.43) < 0.01, String(m));
});

test('loan balance falls to zero at the end of the term and matches a month-by-month schedule', () => {
  const loan = 100000, rate = 6, term = 10;
  let bal = loan;
  const m = monthlyPayment(loan, rate, term);
  for (let k = 1; k <= 37; k++) bal = bal * (1 + rate / 1200) - m;
  assert.ok(Math.abs(balanceAfter(loan, rate, term, 37) - bal) < 0.01);
  assert.equal(balanceAfter(loan, rate, term, 120), 0);
});

test('series covers years 1 to 30 with finite values', () => {
  const pts = series(base);
  assert.equal(pts.length, MAX_YEARS);
  assert.equal(pts[0].year, 1);
  assert.equal(pts[MAX_YEARS - 1].year, MAX_YEARS);
  for (const p of pts) assert.ok(Number.isFinite(p.rent) && Number.isFinite(p.buy));
});

test('renting costs grow by the rent increase, with no growth it is simply twelve months a year', () => {
  const flat = series({ ...base, rentGrowth: 0, returnPct: 0 });
  assert.equal(flat[0].rent, 600 * 12);
  assert.equal(flat[9].rent, 600 * 12 * 10);
});

test('a dearer rent brings break-even forward, a cheaper rent pushes it back or removes it', () => {
  const at = (rent: number) => breakEven(series({ ...base, rent })) ?? Infinity;
  assert.ok(at(1200) <= at(600));
  assert.ok(at(300) >= at(600));
  assert.ok(series({ ...base, rent: 1200 })[9].rent > series({ ...base, rent: 300 })[9].rent);
});

test('break-even is the first year buying is no dearer than renting', () => {
  const pts = series(base);
  const be = breakEven(pts);
  assert.ok(be !== null && be >= 1 && be <= MAX_YEARS);
  assert.ok(pts[be! - 1].buy <= pts[be! - 1].rent);
  if (be! > 1) assert.ok(pts[be! - 2].buy > pts[be! - 2].rent);
});

test('a flat that appreciates fast and rents dear makes buying cheaper from the first year', () => {
  const pts = series({ ...base, rent: 2000, appreciation: 12, rentGrowth: 0 });
  assert.equal(breakEven(pts), 1);
});

test('validate accepts defaults and rejects out of range values and a fractional term', () => {
  const ok = validate({ price: '120,000', downPct: '20', rate: '7.9', term: '25', closingPct: '4', upkeepPct: '1', sellPct: '3', appreciation: '-2', rent: '600', rentGrowth: '3', returnPct: '5' });
  assert.equal(ok.ok, true);
  assert.equal(ok.values?.price, 120000);
  const bad = validate({ price: '10', downPct: '105', rate: '7', term: '25.5', closingPct: '4', upkeepPct: '1', sellPct: '3', appreciation: '3', rent: '', rentGrowth: '3', returnPct: '5' });
  assert.equal(bad.ok, false);
  assert.equal(bad.errors.price, true);
  assert.equal(bad.errors.downPct, true);
  assert.equal(bad.errors.term, true);
  assert.equal(bad.errors.rent, true);
});

test('a deposit of the full price means no loan, no payments and no interest to pay', () => {
  assert.equal(monthlyPayment(0, 7.9, 25), 0);
  const pts = series({ ...base, downPct: 100 });
  assert.ok(pts.every((p) => Number.isFinite(p.buy) && Number.isFinite(p.rent)));
  assert.equal(validate({ price: '120000', downPct: '100', rate: '7', term: '25', closingPct: '4', upkeepPct: '1', sellPct: '3', appreciation: '3', rent: '600', rentGrowth: '3', returnPct: '5' }).ok, true);
});

test('with zero interest the payments are the loan split evenly and the balance falls in a straight line', () => {
  assert.equal(monthlyPayment(96000, 0, 25), 320);
  assert.equal(balanceAfter(96000, 0, 25, 150), 48000);
});
