// Will it fit? Room sizes for each flat, furniture pieces in centimetres, and the checks for walls and overlaps.
// Pure, no DOM. Room sizes are estimates from the flat's size and bedroom count: measure the real room before you buy.
import { listings } from '../../site/content';

export const STEP = 5;
export const MIN_SIDE = 150;
export const MAX_SIDE = 1500;
export const MAX_PIECES = 12;

export const ROOM_KEYS = ['living', 'kitchen', 'bath', 'bed1', 'bed2', 'bed3', 'bed4'] as const;
export type RoomKey = (typeof ROOM_KEYS)[number];

export interface RoomSize { key: RoomKey; w: number; l: number }

export interface Preset { id: string; w: number; d: number; room: 'living' | 'bed' | 'kitchen' | 'any' }

/** Typical sizes in centimetres. Check the piece you actually buy. */
export const PRESETS: Preset[] = [
  { id: 'sofa', w: 220, d: 90, room: 'living' },
  { id: 'armchair', w: 80, d: 85, room: 'living' },
  { id: 'coffee-table', w: 110, d: 60, room: 'living' },
  { id: 'tv-unit', w: 160, d: 45, room: 'living' },
  { id: 'dining-table', w: 160, d: 90, room: 'any' },
  { id: 'bookcase', w: 90, d: 35, room: 'any' },
  { id: 'double-bed', w: 160, d: 200, room: 'bed' },
  { id: 'single-bed', w: 90, d: 200, room: 'bed' },
  { id: 'wardrobe', w: 120, d: 60, room: 'bed' },
  { id: 'desk', w: 120, d: 60, room: 'any' },
  { id: 'fridge', w: 60, d: 65, room: 'kitchen' },
  { id: 'kitchen-table', w: 120, d: 75, room: 'kitchen' },
];

export type Rotation = 0 | 90;

export interface Piece {
  id: string;
  preset: string;
  x: number;
  y: number;
  w: number;
  d: number;
  rot: Rotation;
}

export interface SavedRoom { w: number; l: number; items: Piece[] }
export type FitStore = Record<string, Partial<Record<RoomKey, SavedRoom>>>;

export type DimError = 'required' | 'number' | 'range';
export type Parsed = { ok: true; value: number } | { ok: false; error: DimError };

const round5 = (n: number) => Math.round(n / STEP) * STEP;

/** Reads a centimetre value typed by a visitor: whole or decimal numbers, no units, between MIN and MAX. */
export function parseCm(raw: string, min = MIN_SIDE, max = MAX_SIDE): Parsed {
  const s = (raw ?? '').trim();
  if (s === '') return { ok: false, error: 'required' };
  if (!/^\d+(\.\d+)?$/.test(s)) return { ok: false, error: 'number' };
  const v = Number(s);
  if (v < min || v > max) return { ok: false, error: 'range' };
  return { ok: true, value: round5(v) };
}

/**
 * Approximate room sizes for a flat of `sqm` square metres with `beds` bedrooms.
 * Living room gets the most area, then bedrooms, kitchen and bathroom. About 10% goes to corridors.
 */
export function approxRooms(sqm: number, beds: number): RoomSize[] {
  const n = Math.max(1, Math.min(4, Math.round(beds)));
  const weights: [RoomKey, number][] = [['living', 3], ['kitchen', 1.2], ['bath', 0.8]];
  for (let i = 1; i <= n; i++) weights.push([`bed${i}` as RoomKey, 1.6]);
  const total = weights.reduce((s, [, w]) => s + w, 0);
  const usable = sqm * 0.9;
  return weights.map(([key, w]) => {
    const area = (usable * w) / total;
    const width = Math.min(MAX_SIDE, Math.max(MIN_SIDE, round5(Math.sqrt(area * 1.25) * 100)));
    const length = Math.min(MAX_SIDE, Math.max(MIN_SIDE, round5((area * 10000) / width)));
    return { key, w: width, l: length };
  });
}

export function roomsFor(listingId: string): RoomSize[] {
  const l = listings.find((x) => x.id === listingId);
  return l ? approxRooms(l.sqm, l.beds) : [];
}

export function footprint(p: Pick<Piece, 'w' | 'd' | 'rot'>): { w: number; d: number } {
  return p.rot === 90 ? { w: p.d, d: p.w } : { w: p.w, d: p.d };
}

/** Moves a piece by whole steps and keeps it on the room floor where the piece is small enough to fit. */
export function clampPosition(p: Piece, room: { w: number; l: number }): { x: number; y: number } {
  const f = footprint(p);
  const x = Math.min(Math.max(0, p.x), Math.max(0, room.w - f.w));
  const y = Math.min(Math.max(0, p.y), Math.max(0, room.l - f.d));
  return { x: round5(x), y: round5(y) };
}

export function overlaps(a: Piece, b: Piece): boolean {
  const fa = footprint(a);
  const fb = footprint(b);
  return a.x < b.x + fb.w && b.x < a.x + fa.w && a.y < b.y + fb.d && b.y < a.y + fa.d;
}

export type Status = 'ok' | 'outside' | 'clash' | 'larger';

export interface PieceCheck {
  id: string;
  status: Status;
  /** Ids of pieces this one overlaps. */
  clashes: string[];
}

/** Each piece gets one status: larger than the room, outside the walls, overlapping another piece, or ok. */
export function checkLayout(room: { w: number; l: number }, pieces: Piece[]): PieceCheck[] {
  return pieces.map((p) => {
    const f = footprint(p);
    const clashes = pieces.filter((o) => o.id !== p.id && overlaps(p, o)).map((o) => o.id);
    // Larger means it fits in neither direction. A piece that only fits turned is "outside" until it is turned.
    const larger = (f.w > room.w || f.d > room.l) && (f.d > room.w || f.w > room.l);
    const outside = p.x < 0 || p.y < 0 || p.x + f.w > room.w || p.y + f.d > room.l;
    const status: Status = larger ? 'larger' : outside ? 'outside' : clashes.length ? 'clash' : 'ok';
    return { id: p.id, status, clashes };
  });
}

/** Free floor left in the room as a share of its area, from 0 to 100. Negative values are not shown. */
export function freeFloorPercent(room: { w: number; l: number }, pieces: Piece[]): number {
  const area = room.w * room.l;
  if (area <= 0) return 0;
  const used = pieces.reduce((s, p) => {
    const f = footprint(p);
    return s + f.w * f.d;
  }, 0);
  return Math.max(0, Math.round(((area - used) / area) * 100));
}

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function cleanPiece(x: unknown): Piece | null {
  if (!x || typeof x !== 'object') return null;
  const p = x as Piece;
  if (typeof p.id !== 'string' || p.id.length === 0 || p.id.length > 40) return null;
  if (!PRESETS.some((pr) => pr.id === p.preset)) return null;
  if (!isNum(p.w) || !isNum(p.d) || !isNum(p.x) || !isNum(p.y)) return null;
  if (p.w < 10 || p.d < 10 || p.w > MAX_SIDE || p.d > MAX_SIDE) return null;
  if (p.x < 0 || p.y < 0 || p.x > MAX_SIDE || p.y > MAX_SIDE) return null;
  const rot: Rotation = p.rot === 90 ? 90 : 0;
  return { id: p.id, preset: p.preset, x: round5(p.x), y: round5(p.y), w: round5(p.w), d: round5(p.d), rot };
}

/** Keeps only well-formed saved data for flats that still exist. Anything else is dropped, never trusted. */
export function cleanStore(x: unknown, listingIds: string[]): FitStore {
  const out: FitStore = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  const known = new Set(listingIds);
  for (const [listingId, rooms] of Object.entries(x as Record<string, unknown>)) {
    if (!known.has(listingId) || !rooms || typeof rooms !== 'object') continue;
    const kept: Partial<Record<RoomKey, SavedRoom>> = {};
    for (const key of ROOM_KEYS) {
      const raw = (rooms as Record<string, unknown>)[key] as Partial<SavedRoom> | undefined;
      if (!raw || !isNum(raw.w) || !isNum(raw.l)) continue;
      const w = parseCm(String(raw.w));
      const l = parseCm(String(raw.l));
      if (!w.ok || !l.ok) continue;
      const items = Array.isArray(raw.items) ? raw.items.map((p) => cleanPiece(p)).filter((p): p is Piece => p !== null).slice(0, MAX_PIECES) : [];
      kept[key] = { w: w.value, l: l.value, items };
    }
    if (Object.keys(kept).length) out[listingId] = kept;
  }
  return out;
}

/** First spot on a 25 cm grid where the piece fits inside the room without touching another piece. Falls back to the corner. */
export function freeSpot(p: Piece, room: { w: number; l: number }, others: Piece[]): { x: number; y: number } {
  const f = footprint(p);
  for (let y = 0; y + f.d <= room.l; y += 25) {
    for (let x = 0; x + f.w <= room.w; x += 25) {
      const cand = { ...p, x, y };
      if (!others.some((o) => overlaps(cand, o))) return { x, y };
    }
  }
  return { x: 0, y: 0 };
}

export function newPieceId(n: number): string {
  return `p${Date.now().toString(36)}${n}${Math.floor(Math.random() * 1000).toString(36)}`;
}
