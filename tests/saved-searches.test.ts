import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listings } from '../src/site/content';
import { addSearch, cleanSearches, countMatches, markSeen, matchIds, MAX_SEARCHES, parsePrice, type SavedSearch } from '../src/features/saved-searches/logic';

const base = { id: 'a', name: '', kind: 'rent' as const, area: 'all' as const, beds: 0, maxPrice: 2000, seen: [] };

test('a search with no filters matches every rental, and a buy search only buys', () => {
  const rents = listings.filter((l) => l.kind === 'rent').length;
  assert.equal(matchIds(base).length, rents);
  const buys = matchIds({ ...base, kind: 'buy', maxPrice: 300000 });
  assert.ok(buys.every((id) => listings.find((l) => l.id === id)?.kind === 'buy'));
});

test('a lower price and a bedroom count narrow the matches, and every match really meets them', () => {
  const cheap = matchIds({ ...base, maxPrice: 600 });
  for (const id of cheap) assert.ok((listings.find((l) => l.id === id)?.price ?? Infinity) <= 600);
  const two = matchIds({ ...base, beds: 2 });
  for (const id of two) assert.equal(listings.find((l) => l.id === id)?.beds, 2);
  const four = matchIds({ ...base, beds: 4 });
  for (const id of four) assert.ok((listings.find((l) => l.id === id)?.beds ?? 0) >= 4);
});

test('a new search starts with every current match seen, so nothing is new until the data changes', () => {
  const r = addSearch([], { name: 'Test', kind: 'rent', area: 'all', beds: 0, maxPrice: 2000 }, 'x1');
  assert.ok(r.ok);
  const s = r.ok ? r.list[0] : base;
  assert.equal(countMatches(s).fresh.length, 0);
  assert.equal(countMatches({ ...s, seen: [] }).fresh.length, countMatches(s).total);
});

test('homes missing from the seen list are new, and marking seen clears them', () => {
  const s: SavedSearch = { ...base, seen: matchIds(base).slice(1) };
  assert.deepEqual(countMatches(s).fresh, [matchIds(base)[0]]);
  assert.deepEqual(countMatches(markSeen(s)).fresh, []);
});

test('names are trimmed and cut to the maximum length, and the list has a limit', () => {
  const r = addSearch([], { name: '   ' + 'x'.repeat(60) + '  ', kind: 'rent', area: 'all', beds: 0, maxPrice: 2000 }, 'n1');
  assert.ok(r.ok);
  assert.equal(r.ok && r.list[0].name.length, 40);
  let list: SavedSearch[] = [];
  for (let i = 0; i < MAX_SEARCHES; i++) {
    const add = addSearch(list, { name: '', kind: 'rent', area: 'all', beds: 0, maxPrice: 2000 }, `s${i}`);
    assert.ok(add.ok);
    if (add.ok) list = add.list;
  }
  assert.deepEqual(addSearch(list, { name: '', kind: 'rent', area: 'all', beds: 0, maxPrice: 2000 }, 'extra'), { ok: false, error: 'limit' });
});

test('a typed price is refused when blank, not a number, or outside the range for rent or buy', () => {
  assert.deepEqual(parsePrice('', 'rent'), { ok: false, error: 'required' });
  assert.deepEqual(parsePrice('cheap', 'rent'), { ok: false, error: 'number' });
  assert.deepEqual(parsePrice('100', 'rent'), { ok: false, error: 'range' });
  assert.deepEqual(parsePrice('1e9', 'buy'), { ok: false, error: 'range' });
  assert.deepEqual(parsePrice('1,200', 'rent'), { ok: true, value: 1200 });
  assert.deepEqual(parsePrice('90000', 'buy'), { ok: true, value: 90000 });
});

test('saved data keeps only real kinds, areas, price ranges and listing ids', () => {
  const good = { id: 'k1', name: 'Ok', kind: 'rent', area: 'abdoun', beds: 2, maxPrice: 900, seen: ['nope', listings[0].id, listings[0].id] };
  const bad = [
    { ...good, id: 'k2', kind: 'lease' },
    { ...good, id: 'k3', area: 'atlantis' },
    { ...good, id: 'k4', beds: 9 },
    { ...good, id: 'k5', maxPrice: 50 },
    { ...good, id: 'k6', maxPrice: 'lots' },
    { ...good, id: '' },
    good,
    null,
  ];
  const kept = cleanSearches([...bad, { ...good, id: 'k1' }]);
  assert.equal(kept.length, 1);
  assert.deepEqual(kept[0].seen, [listings[0].id]);
  assert.deepEqual(cleanSearches('not a list'), []);
});
