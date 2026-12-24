import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWhole, splitCosts } from '../src/features/flatmate-split/logic';

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

test('amounts always add up to the rent plus bills, whatever the room sizes', () => {
  const people = [{ name: 'a', sqm: 14 }, { name: 'b', sqm: 11 }, { name: 'c', sqm: 9 }];
  for (const [rent, bills, pct] of [[600, 45, 30], [701, 33, 0], [1000, 0, 100], [299, 17, 47]] as const) {
    assert.equal(sum(splitCosts(rent, bills, pct, people)), rent + bills);
  }
});

test('with every shared, equal rooms share the rent equally and bills are equal too', () => {
  const people = [{ name: '', sqm: 10 }, { name: '', sqm: 30 }];
  assert.deepEqual(splitCosts(600, 40, 100, people), [320, 320]);
});

test('a bigger room never pays less than a smaller one', () => {
  const people = [{ name: '', sqm: 9 }, { name: '', sqm: 13 }, { name: '', sqm: 17 }, { name: '', sqm: 12 }];
  const shares = splitCosts(777, 55, 20, people);
  const pairs = people.map((p, i) => [p.sqm, shares[i]] as const).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < pairs.length; i++) assert.ok(pairs[i][1] >= pairs[i - 1][1]);
});

test('a room twice as big pays more of the private part, and nothing is negative or empty', () => {
  const shares = splitCosts(900, 0, 0, [{ name: '', sqm: 10 }, { name: '', sqm: 20 }]);
  assert.deepEqual(shares, [300, 600]);
  assert.ok(splitCosts(50, 0, 0, [{ name: '', sqm: 0 }, { name: '', sqm: 0 }]).every((x) => x >= 0));
  assert.deepEqual(splitCosts(100, 0, 0, []), []);
});

test('rent and bills are read as whole dinars within their limits', () => {
  assert.deepEqual(parseWhole('', 50, 5000), { ok: false, error: 'required' });
  assert.deepEqual(parseWhole('', 0, 1000, 0), { ok: true, value: 0 });
  assert.deepEqual(parseWhole('600.5', 50, 5000), { ok: false, error: 'number' });
  assert.deepEqual(parseWhole('-5', 50, 5000), { ok: false, error: 'number' });
  assert.deepEqual(parseWhole('40', 50, 5000), { ok: false, error: 'range' });
  assert.deepEqual(parseWhole(' 600 ', 50, 5000), { ok: true, value: 600 });
});
