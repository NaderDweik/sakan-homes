import { test } from 'node:test';
import assert from 'node:assert/strict';
import { focusStep, openedClauses, toggle } from '../src/features/lease-explainer/logic';
import { en, ar } from '../src/features/lease-explainer/strings';

test('Arabic has the same clauses in the same order as English, each with every field filled', () => {
  assert.deepEqual(ar.clauses.map((c) => c.id), en.clauses.map((c) => c.id));
  for (const c of [...en.clauses, ...ar.clauses]) {
    assert.ok(c.title && c.sample && c.plain && c.ask, `empty field in ${c.id}`);
  }
  assert.equal(new Set(en.clauses.map((c) => c.id)).size, en.clauses.length, 'clause ids repeat');
});

test('the sample is marked as a sample in both languages, and no copy uses an em dash', () => {
  assert.match(en.sampleTag, /Sample/);
  assert.match(ar.sampleTag, /عينة/);
  assert.ok(!JSON.stringify(en).includes('—'), 'em dash in English copy');
  assert.ok(!JSON.stringify(ar).includes('—'), 'em dash in Arabic copy');
});

test('toggle opens a clause, closes it again, and never changes the list it was given', () => {
  const before = ['rent'];
  const opened = toggle(before, 'deposit');
  assert.deepEqual(opened, ['rent', 'deposit']);
  assert.deepEqual(before, ['rent']);
  assert.deepEqual(toggle(opened, 'rent'), ['deposit']);
});

test('questions follow lease order, not the order the clauses were tapped', () => {
  const picked = openedClauses(en.clauses, ['bills', 'term', 'nope']);
  assert.deepEqual(picked.map((c) => c.id), ['term', 'bills']);
  assert.deepEqual(openedClauses(en.clauses, []), []);
});

test('arrow keys, Home and End move between headings and stop at the ends', () => {
  assert.equal(focusStep(0, 'ArrowDown', 8), 1);
  assert.equal(focusStep(7, 'ArrowDown', 8), 7);
  assert.equal(focusStep(0, 'ArrowUp', 8), 0);
  assert.equal(focusStep(3, 'End', 8), 7);
  assert.equal(focusStep(5, 'Home', 8), 0);
  assert.equal(focusStep(2, 'Enter', 8), null);
  assert.equal(focusStep(-1, 'ArrowDown', 8), null);
  assert.equal(focusStep(0, 'ArrowDown', 0), null);
});
