// Saved searches: a set of listing filters kept on this device, with how many homes match now and how many are new since they were last seen. Pure, no DOM.
import { listings } from '../../site/content';
import type { Listing, AreaId, Kind } from '../../site/content';
import { filterListings, defaultFilters, rangeFor, parseNum } from '../../site/logic';
import type { Filters } from '../../site/logic';

export const MAX_SEARCHES = 10;
export const MAX_NAME = 40;

export interface SavedSearch {
  id: string;
  name: string;
  kind: Kind;
  area: AreaId | 'all';
  beds: number;
  maxPrice: number;
  /** Listing ids that matched when the visitor last looked. Anything matching now and not here is new. */
  seen: string[];
}

export type SearchError = 'required' | 'number' | 'range' | 'limit';

const AREA_IDS = new Set<string>(listings.map((l) => l.area));
const KIND_IDS = new Set<string>(['rent', 'buy']);
const LISTING_IDS = new Set<string>(listings.map((l) => l.id));

/** The filters a search really uses. Sort and the favourites switch are not part of a saved search. */
export function filtersOf(s: Pick<SavedSearch, 'kind' | 'area' | 'beds' | 'maxPrice'>): Filters {
  return { ...defaultFilters(), kind: s.kind, area: s.area, beds: s.beds, maxPrice: s.maxPrice };
}

export function matchIds(s: SavedSearch, all: Listing[] = listings): string[] {
  return filterListings(all, filtersOf(s), []).map((l) => l.id);
}

/** Counts for the page: all matches, and those not seen before. */
export function countMatches(s: SavedSearch, all: Listing[] = listings): { total: number; fresh: string[] } {
  const ids = matchIds(s, all);
  const seen = new Set(s.seen);
  return { total: ids.length, fresh: ids.filter((id) => !seen.has(id)) };
}

export function markSeen(s: SavedSearch, all: Listing[] = listings): SavedSearch {
  return { ...s, seen: matchIds(s, all) };
}

/** Parses a highest price typed by a visitor, within the range of the chosen kind. */
export function parsePrice(raw: string, kind: Kind): { ok: true; value: number } | { ok: false; error: SearchError } {
  const s = (raw ?? '').trim();
  if (s === '') return { ok: false, error: 'required' };
  const v = parseNum(s);
  if (v === null || !Number.isFinite(v)) return { ok: false, error: 'number' };
  const r = rangeFor(kind);
  if (v < r.min || v > r.max) return { ok: false, error: 'range' };
  return { ok: true, value: v };
}

/** Adds a search built from the filters. It starts with every current match as seen, so only later changes count as new. */
export function addSearch(list: SavedSearch[], input: { name: string; kind: Kind; area: AreaId | 'all'; beds: number; maxPrice: number }, id: string, all: Listing[] = listings): { ok: true; list: SavedSearch[] } | { ok: false; error: SearchError } {
  if (list.length >= MAX_SEARCHES) return { ok: false, error: 'limit' };
  const base: SavedSearch = { id, name: input.name.trim().slice(0, MAX_NAME), kind: input.kind, area: input.area, beds: input.beds, maxPrice: input.maxPrice, seen: [] };
  return { ok: true, list: [...list, markSeen(base, all)] };
}

/** Keeps only well-formed searches with known areas and kinds. Stored ids of homes that no longer exist are dropped. */
export function cleanSearches(x: unknown): SavedSearch[] {
  if (!Array.isArray(x)) return [];
  const out: SavedSearch[] = [];
  const ids = new Set<string>();
  for (const raw of x.slice(0, MAX_SEARCHES)) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === 'string' && r.id.length > 0 && r.id.length <= 40 ? r.id : '';
    if (!id || ids.has(id)) continue;
    if (typeof r.kind !== 'string' || !KIND_IDS.has(r.kind)) continue;
    const kind = r.kind as Kind;
    if (r.area !== 'all' && (typeof r.area !== 'string' || !AREA_IDS.has(r.area))) continue;
    const beds = typeof r.beds === 'number' && Number.isInteger(r.beds) && r.beds >= 0 && r.beds <= 4 ? r.beds : -1;
    const price = typeof r.maxPrice === 'number' && Number.isFinite(r.maxPrice) ? r.maxPrice : NaN;
    if (beds < 0 || !Number.isFinite(price)) continue;
    const range = rangeFor(kind);
    if (price < range.min || price > range.max) continue;
    const seen = Array.isArray(r.seen) ? [...new Set(r.seen.filter((s): s is string => typeof s === 'string' && LISTING_IDS.has(s)))] : [];
    const name = typeof r.name === 'string' ? r.name.trim().slice(0, MAX_NAME) : '';
    ids.add(id);
    out.push({ id, name, kind, area: r.area as AreaId | 'all', beds, maxPrice: price, seen });
  }
  return out;
}
