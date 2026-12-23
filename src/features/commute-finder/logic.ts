// Commute finder: pick a work area, and every flat is ranked by an estimated travel time from its own area.
// Travel times are estimates from straight-line distance between rough area centres, a road detour factor and a typical speed. They are not route data.
import { areas, listings } from '../../site/content';
import type { AreaId, Listing } from '../../site/content';

export const MODES = ['car', 'bus'] as const;
export type Mode = (typeof MODES)[number];

/** Rough centre of each area, in degrees. Only used to measure distance between areas. */
export const CENTRES: Record<AreaId, { lat: number; lng: number }> = {
  abdoun: { lat: 31.9447, lng: 35.8998 },
  sweifieh: { lat: 31.9716, lng: 35.8641 },
  jabal: { lat: 31.9527, lng: 35.9266 },
  dabouq: { lat: 31.9915, lng: 35.8568 },
  shmeisani: { lat: 31.9639, lng: 35.9083 },
  khalda: { lat: 31.9833, lng: 35.8831 },
  rabieh: { lat: 32.0005, lng: 35.87 },
  deir: { lat: 31.944, lng: 35.833 },
};

/** Road distance is longer than the straight line; this is the usual city allowance. */
export const DETOUR = 1.35;
/** Average km/h in Amman traffic, with the minutes a trip adds on top. */
const PROFILE: Record<Mode, { kmh: number; extra: number }> = {
  car: { kmh: 22, extra: 4 },
  bus: { kmh: 14, extra: 12 },
};
export const MIN_MINUTES = 5;

const AREA_IDS = new Set<string>(areas.map((a) => a.id));

export function isArea(x: unknown): x is AreaId {
  return typeof x === 'string' && AREA_IDS.has(x);
}

export function isMode(x: unknown): x is Mode {
  return typeof x === 'string' && (MODES as readonly string[]).includes(x);
}

/** Straight-line distance in km between two area centres. */
export function kmBetween(a: AreaId, b: AreaId): number {
  const p = CENTRES[a];
  const q = CENTRES[b];
  const rad = Math.PI / 180;
  const dLat = (q.lat - p.lat) * rad;
  const dLng = (q.lng - p.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(p.lat * rad) * Math.cos(q.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Estimated minutes from one area to another by the chosen mode, rounded to whole minutes. */
export function minutesBetween(from: AreaId, to: AreaId, mode: Mode): number {
  const pr = PROFILE[mode];
  const road = kmBetween(from, to) * DETOUR;
  return Math.max(MIN_MINUTES, Math.round((road / pr.kmh) * 60 + pr.extra));
}

export interface Ranked { listing: Listing; minutes: number }

/** Flats ordered by estimated time to work, then by price. Ties keep a stable order by id. */
export function rankByCommute(work: AreaId, mode: Mode, all: Listing[] = listings): Ranked[] {
  return all
    .map((listing) => ({ listing, minutes: minutesBetween(listing.area, work, mode) }))
    .sort((a, b) => a.minutes - b.minutes || a.listing.price - b.listing.price || (a.listing.id < b.listing.id ? -1 : 1));
}

export interface SavedCommute { work: AreaId; mode: Mode }

export function cleanCommute(x: unknown): SavedCommute | null {
  if (!x || typeof x !== 'object') return null;
  const r = x as Record<string, unknown>;
  return isArea(r.work) && isMode(r.mode) ? { work: r.work, mode: r.mode } : null;
}
