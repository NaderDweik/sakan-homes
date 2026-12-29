import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addVote, checkShare, cleanName, cleanVotes, decodeShare, encodeShare, fromBase64Url, moveItem, NAME_MAX,
  payloadFrom, SHARE_MAX, tally, toBase64Url, type VoteShare,
} from '../src/features/share-shortlist/logic';

const known = ['sh-1', 'sh-2', 'sh-3', 'sh-4'];

test('text survives the link round trip, Arabic and symbols included', () => {
  const text = 'شقة عبدون ✓ 780 JOD';
  assert.equal(fromBase64Url(toBase64Url(text)), text);
  assert.ok(!/[+/=]/.test(toBase64Url(text)), 'link form must be url safe');
});

test('a broken or foreign link value is rejected, never thrown', () => {
  assert.equal(decodeShare('not*valid', known), null);
  assert.equal(decodeShare('', known), null);
  assert.equal(decodeShare(null, known), null);
  assert.equal(decodeShare(toBase64Url('{"v":1,"k":"l","ids":["sh-1"'), known), null, 'cut JSON');
  assert.equal(decodeShare(toBase64Url('{"v":2,"k":"l","ids":["sh-1"]}'), known), null, 'unknown version');
  assert.equal(decodeShare(toBase64Url('{"v":1,"k":"l","ids":["sh-9"]}'), known), null, 'unknown listing');
  assert.equal(decodeShare(toBase64Url('{"v":1,"k":"l","ids":["sh-1","sh-1"]}'), known), null, 'duplicate listing');
});

test('a link longer than about 2 KB is refused on encoding and on opening', () => {
  const many = Array.from({ length: 11 }, (_, i) => `sh-${i}`);
  assert.equal(checkShare({ v: 1, k: 'l', ids: many }, many), null, 'more than ten flats');
  assert.equal(decodeShare('A'.repeat(SHARE_MAX + 1), known), null);
  assert.equal(encodeShare({ v: 1, k: 'v', n: 'x'.repeat(NAME_MAX), o: known }) !== null, true);
});

test('a list link round trips to the same ids, in order', () => {
  const enc = encodeShare({ v: 1, k: 'l', ids: ['sh-3', 'sh-1'] });
  assert.ok(enc);
  assert.deepEqual(decodeShare(enc, known), { v: 1, k: 'l', ids: ['sh-3', 'sh-1'] });
});

test('names are trimmed and cut to the limit, and an empty name stays empty', () => {
  assert.equal(cleanName('  Mum  '), 'Mum');
  assert.equal(cleanName('ا'.repeat(40)).length, NAME_MAX);
  assert.equal(cleanName('   '), '');
  assert.equal(cleanName(42), '');
});

test('a pasted link gives its payload, and a bare payload is taken as it is', () => {
  assert.equal(payloadFrom('https://x.example/#/shortlist?d=AbC_-9'), 'AbC_-9');
  assert.equal(payloadFrom('  AbC_-9  '), 'AbC_-9');
  assert.equal(payloadFrom('hello world'), null);
});

test('tally gives the top flat most points, and ties keep the shortlist order', () => {
  const votes: VoteShare[] = [
    { v: 1, k: 'v', n: 'A', o: ['sh-2', 'sh-1'] },
    { v: 1, k: 'v', n: 'B', o: ['sh-2', 'sh-3'] },
    { v: 1, k: 'v', n: 'C', o: ['sh-1', 'sh-3'] },
  ];
  const rows = tally(votes, ['sh-1', 'sh-2', 'sh-3']);
  assert.deepEqual(rows.map((r) => r.id), ['sh-2', 'sh-1', 'sh-3']);
  assert.equal(rows[0].points, 2 + 2);
  assert.equal(rows[0].firsts, 2);
  assert.equal(tally([], ['sh-1'])[0].points, 0);
});

test('a second vote from the same name replaces the first, and the list keeps only the last twenty', () => {
  const first: VoteShare = { v: 1, k: 'v', n: 'Mum', o: ['sh-1'] };
  const again: VoteShare = { v: 1, k: 'v', n: 'Mum', o: ['sh-2'] };
  assert.deepEqual(addVote([first], again), [again]);
  const many = Array.from({ length: 25 }, (_, i) => ({ v: 1 as const, k: 'v' as const, n: `p${i}`, o: ['sh-1'] }));
  const kept = addVote(many, { v: 1, k: 'v', n: 'new', o: ['sh-1'] });
  assert.equal(kept.length, 20);
  assert.equal(kept.at(-1)?.n, 'new');
});

test('moving a flat stays inside the list and never changes the list it was given', () => {
  const ids = ['a', 'b', 'c'];
  assert.deepEqual(moveItem(ids, 1, -1), ['b', 'a', 'c']);
  assert.deepEqual(moveItem(ids, 0, -1), ids);
  assert.deepEqual(moveItem(ids, 2, 1), ids);
  assert.deepEqual(ids, ['a', 'b', 'c']);
});

test('stored votes that fail the checks are dropped, the rest are kept', () => {
  const good = { v: 1, k: 'v', n: 'Dad', o: ['sh-1'] };
  const bad = { v: 1, k: 'v', n: 'Eve', o: ['gone'] };
  assert.deepEqual(cleanVotes([good, bad, 'x', null, { k: 'l', ids: ['sh-1'] }], known), [{ v: 1, k: 'v', n: 'Dad', o: ['sh-1'] }]);
  assert.deepEqual(cleanVotes('nope', known), []);
});
