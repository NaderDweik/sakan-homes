import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listings } from '../src/site/content';
import {
  approxRooms,
  checkLayout,
  cleanPiece,
  cleanStore,
  clampPosition,
  footprint,
  freeFloorPercent,
  freeSpot,
  MAX_SIDE,
  MIN_SIDE,
  newPieceId,
  overlaps,
  parseCm,
  PRESETS,
  roomsFor,
  type Piece,
} from '../src/features/furniture-fit/logic';

const room = { w: 400, l: 300 };
const piece = (id: string, x: number, y: number, w: number, d: number, rot: 0 | 90 = 0): Piece => ({ id, preset: 'sofa', x, y, w, d, rot });

test('typed sizes: blank, words, negatives and out of range are refused', () => {
  assert.deepEqual(parseCm(''), { ok: false, error: 'required' });
  assert.deepEqual(parseCm('   '), { ok: false, error: 'required' });
  assert.deepEqual(parseCm('wide'), { ok: false, error: 'number' });
  assert.deepEqual(parseCm('-300'), { ok: false, error: 'number' });
  assert.deepEqual(parseCm('3e2'), { ok: false, error: 'number' });
  assert.deepEqual(parseCm('100'), { ok: false, error: 'range' });
  assert.deepEqual(parseCm('1600'), { ok: false, error: 'range' });
});

test('valid sizes are rounded to 5 cm and accept decimals', () => {
  assert.deepEqual(parseCm('320'), { ok: true, value: 320 });
  assert.deepEqual(parseCm('322'), { ok: true, value: 320 });
  assert.deepEqual(parseCm('323.4'), { ok: true, value: 325 });
  assert.deepEqual(parseCm(' 150 '), { ok: true, value: 150 });
  assert.deepEqual(parseCm(String(MAX_SIDE)), { ok: true, value: MAX_SIDE });
  assert.deepEqual(parseCm('80', 10), { ok: true, value: 80 });
});

test('approximate rooms add up to most of the flat and the living room is the largest', () => {
  for (const l of listings) {
    const rooms = approxRooms(l.sqm, l.beds);
    const area = rooms.reduce((s, r) => s + (r.w * r.l) / 10000, 0);
    assert.ok(area > l.sqm * 0.7 && area <= l.sqm * 1.05, `${l.id} ${area} vs ${l.sqm}`);
    const living = rooms.find((r) => r.key === 'living')!;
    for (const r of rooms) assert.ok(living.w * living.l >= r.w * r.l, `${l.id} ${r.key}`);
  }
});

test('every room has sides inside the allowed range and bedrooms match the bed count', () => {
  for (const beds of [0, 1, 2, 3, 4, 6]) {
    const rooms = approxRooms(150, beds);
    const bedKeys = rooms.filter((r) => r.key.startsWith('bed')).map((r) => r.key);
    assert.equal(bedKeys.length, Math.min(4, Math.max(1, beds)));
    for (const r of rooms) {
      assert.ok(r.w >= MIN_SIDE && r.w <= MAX_SIDE && r.l >= MIN_SIDE && r.l <= MAX_SIDE, `${r.key} ${r.w}x${r.l}`);
      assert.equal(r.w % 5, 0);
      assert.equal(r.l % 5, 0);
    }
  }
});

test('an unknown flat has no rooms', () => {
  assert.deepEqual(roomsFor('nope'), []);
  assert.ok(roomsFor(listings[0].id).length > 0);
});

test('touching edges are not an overlap, but sharing any area is', () => {
  assert.equal(overlaps(piece('a', 0, 0, 100, 100), piece('b', 100, 0, 100, 100)), false);
  assert.equal(overlaps(piece('a', 0, 0, 100, 100), piece('b', 99, 99, 100, 100)), true);
});

test('rotating a piece swaps its width and depth', () => {
  assert.deepEqual(footprint({ w: 220, d: 90, rot: 90 }), { w: 90, d: 220 });
  assert.deepEqual(footprint({ w: 220, d: 90, rot: 0 }), { w: 220, d: 90 });
});

test('each piece gets one status: larger, outside, clash or ok', () => {
  const checks = checkLayout(room, [
    piece('ok', 0, 200, 100, 80),
    piece('out', 350, 0, 100, 100),
    piece('big', 0, 0, 500, 100),
    piece('a', 150, 150, 100, 100),
    piece('b', 200, 200, 100, 100),
  ]);
  const by = Object.fromEntries(checks.map((c) => [c.id, c]));
  assert.equal(by.ok.status, 'ok');
  assert.deepEqual(by.ok.clashes, []);
  assert.equal(by.out.status, 'outside');
  assert.equal(by.big.status, 'larger');
  assert.deepEqual(by.out.clashes, ['big']);
  assert.equal(by.a.status, 'clash');
  assert.deepEqual(by.a.clashes, ['b']);
  assert.equal(by.b.status, 'clash');
});

test('larger means it fits in neither direction; a piece that only fits turned is outside until turned', () => {
  assert.equal(checkLayout({ w: 300, l: 250 }, [piece('s', 0, 0, 220, 90)])[0].status, 'ok');
  assert.equal(checkLayout({ w: 200, l: 250 }, [piece('s', 0, 0, 220, 90)])[0].status, 'outside');
  assert.equal(checkLayout({ w: 200, l: 250 }, [piece('s', 0, 0, 220, 90, 90)])[0].status, 'ok');
  assert.equal(checkLayout({ w: 200, l: 150 }, [piece('s', 0, 0, 220, 90)])[0].status, 'larger');
  assert.equal(checkLayout({ w: 200, l: 150 }, [piece('s', 0, 0, 220, 90, 90)])[0].status, 'larger');
  assert.equal(checkLayout({ w: 200, l: 100 }, [piece('s', 0, 0, 220, 90)])[0].status, 'larger');
  assert.equal(checkLayout({ w: 150, l: 150 }, [piece('s', 0, 0, 220, 90)])[0].status, 'larger');
});

test('a piece is ok when it stays inside and touches nothing', () => {
  const [c] = checkLayout(room, [piece('a', 0, 0, 220, 90)]);
  assert.equal(c.status, 'ok');
  // A piece turned on its side only fits if its new footprint does.
  const [turned] = checkLayout({ w: 300, l: 400 }, [piece('t', 0, 0, 220, 90, 90)]);
  assert.equal(turned.status, 'ok');
  const [tooTall] = checkLayout({ w: 300, l: 200 }, [piece('t', 0, 0, 220, 90, 90)]);
  assert.equal(tooTall.status, 'outside');
});

test('dragging stays on the floor and snaps to 5 cm', () => {
  assert.deepEqual(clampPosition(piece('a', -40, 500, 100, 100), room), { x: 0, y: 200 });
  assert.deepEqual(clampPosition(piece('a', 333, 0, 100, 100), room), { x: 300, y: 0 });
  assert.deepEqual(clampPosition(piece('a', 52, 7, 100, 100), room), { x: 50, y: 5 });
  // A piece wider than the room is pinned to the corner rather than sent off the page.
  assert.deepEqual(clampPosition(piece('a', 80, 80, 500, 100), room), { x: 0, y: 80 });
});

test('free floor is a whole percentage and never negative', () => {
  assert.equal(freeFloorPercent(room, []), 100);
  assert.equal(freeFloorPercent({ w: 200, l: 200 }, [piece('a', 0, 0, 100, 200)]), 50);
  assert.equal(freeFloorPercent({ w: 100, l: 100 }, [piece('a', 0, 0, 100, 100), piece('b', 0, 0, 100, 100)]), 0);
});

test('a new piece is placed where it does not touch the others, or in the corner when nothing fits', () => {
  const others = [piece('a', 0, 0, 200, 300)];
  const spot = freeSpot(piece('n', 0, 0, 150, 100), room, others);
  assert.ok(spot.x >= 200, `x ${spot.x}`);
  assert.equal(overlaps({ ...piece('n', 0, 0, 150, 100), ...spot }, others[0]), false);
  assert.deepEqual(freeSpot(piece('n', 0, 0, 500, 500), room, []), { x: 0, y: 0 });
});

test('preset sizes are sensible: nothing is smaller than 10 cm or bigger than the largest room', () => {
  for (const p of PRESETS) {
    assert.ok(p.w >= 10 && p.d >= 10, p.id);
    assert.ok(p.w <= MAX_SIDE && p.d <= MAX_SIDE, p.id);
  }
});

test('a saved piece with a bad preset, bad numbers or a negative spot is dropped', () => {
  assert.equal(cleanPiece({ id: 'x', preset: 'hot-tub', x: 0, y: 0, w: 100, d: 100, rot: 0 }), null);
  assert.equal(cleanPiece({ id: 'x', preset: 'sofa', x: -5, y: 0, w: 100, d: 100, rot: 0 }), null);
  assert.equal(cleanPiece({ id: 'x', preset: 'sofa', x: 0, y: 0, w: 'big', d: 100, rot: 0 }), null);
  assert.equal(cleanPiece({ id: 'x', preset: 'sofa', x: 0, y: 0, w: 100, d: 100, rot: 45 })?.rot, 0);
  assert.equal(cleanPiece('sofa'), null);
});

test('saved data is kept only for known flats and valid rooms', () => {
  const known = [listings[0].id];
  const good = { w: 320, l: 400, items: [{ id: 'p1', preset: 'sofa', x: 0, y: 0, w: 220, d: 90, rot: 0 }, { id: 'bad', preset: 'nope', x: 0, y: 0, w: 1, d: 1, rot: 0 }] };
  const out = cleanStore(
    {
      [known[0]]: { living: good, bed1: { w: 50, l: 300, items: [] }, kitchen: 'junk', bath: { w: 200, l: 200, items: 'x' } },
      'sh-999': { living: good },
    },
    known,
  );
  assert.deepEqual(Object.keys(out), [known[0]]);
  assert.equal(out[known[0]].living?.items.length, 1);
  assert.equal(out[known[0]].bed1, undefined);
  assert.equal(out[known[0]].kitchen, undefined);
  assert.deepEqual(out[known[0]].bath?.items, []);
  assert.deepEqual(cleanStore('nope', known), {});
  assert.deepEqual(cleanStore(['x'], known), {});
});

test('new piece ids are unique across a quick run of adds', () => {
  const ids = new Set(Array.from({ length: 50 }, (_, i) => newPieceId(i)));
  assert.equal(ids.size, 50);
});
