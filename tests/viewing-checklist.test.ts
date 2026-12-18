import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanRating, cleanNotes, cleanChecks, updateCheck, ranked, averageOf, emptyCheck, MAX_NOTES, type Checks } from '../src/features/viewing-checklist/logic';

const ids = ['sh-1', 'sh-2', 'sh-3'];
const TODAY = '2026-12-15';

test('ratings are whole numbers from 0 to 5 and junk becomes 0', () => {
  assert.equal(cleanRating('4'), 4);
  assert.equal(cleanRating(9), 5);
  assert.equal(cleanRating(-2), 0);
  assert.equal(cleanRating(2.6), 3);
  assert.equal(cleanRating('great'), 0);
  assert.equal(cleanRating(undefined), 0);
});

test('notes drop control characters, are trimmed and capped', () => {
  assert.equal(cleanNotes('  hello\u0007 there  '), 'hello there');
  assert.equal(cleanNotes('line one\nline two'), 'line one\nline two');
  assert.equal(cleanNotes('x'.repeat(MAX_NOTES + 50)).length, MAX_NOTES);
  assert.equal(cleanNotes(42), '');
});

test('stored data keeps only known flats and cleans every field', () => {
  const stored = {
    'sh-1': { water: '5', sun: 'x', noise: 3, score: 9, notes: 'quiet street', updated: '2026-12-10' },
    'sh-999': { water: 5, notes: 'not a flat' },
    'sh-2': { water: 0, sun: 0, noise: 0, score: 0, notes: '', updated: TODAY },
    'sh-3': { water: 2, updated: 'yesterday' },
  };
  const got = cleanChecks(stored, ids);
  assert.deepEqual(Object.keys(got).sort(), ['sh-1', 'sh-3']);
  assert.equal(got['sh-1'].water, 5);
  assert.equal(got['sh-1'].score, 5);
  assert.equal(got['sh-1'].sun, 0);
  assert.equal(got['sh-3'].updated, '');
});

test('non-object storage gives an empty list', () => {
  assert.deepEqual(cleanChecks(null, ids), {});
  assert.deepEqual(cleanChecks([1, 2], ids), {});
  assert.deepEqual(cleanChecks('sh-1', ids), {});
});

test('the average uses only the aspects that were rated', () => {
  assert.equal(averageOf(emptyCheck()), null);
  assert.equal(averageOf({ ...emptyCheck(), water: 4, noise: 2 }), 3);
  assert.equal(averageOf({ ...emptyCheck(), water: 5, sun: 4, noise: 3 }), 4);
});

test('updating a flat changes only that flat and stamps the day', () => {
  const start: Checks = { 'sh-1': { ...emptyCheck(), water: 3, updated: '2026-12-01' } };
  const next = updateCheck(start, 'sh-2', { sun: 4 }, TODAY);
  assert.equal(next['sh-1'].water, 3);
  assert.equal(next['sh-2'].sun, 4);
  assert.equal(next['sh-2'].updated, TODAY);
  assert.equal(start['sh-2'], undefined, 'the original map is not changed');
});

test('clearing every field removes the flat from the list', () => {
  const start: Checks = { 'sh-1': { ...emptyCheck(), water: 3, updated: TODAY } };
  const next = updateCheck(start, 'sh-1', { water: 0 }, TODAY);
  assert.equal(next['sh-1'], undefined);
});

test('a bad day stamp is stored as blank rather than trusted', () => {
  const next = updateCheck({}, 'sh-1', { score: 4 }, 'tomorrow');
  assert.equal(next['sh-1'].updated, '');
});

test('the ranking puts the best overall score first, then the best average', () => {
  const all: Checks = {
    'sh-1': { ...emptyCheck(), score: 3, water: 5, updated: TODAY },
    'sh-2': { ...emptyCheck(), score: 5, water: 1, updated: TODAY },
    'sh-3': { ...emptyCheck(), score: 3, water: 4, sun: 4, updated: TODAY },
  };
  assert.deepEqual(ranked(all).map((r) => r.id), ['sh-2', 'sh-1', 'sh-3']);
});
