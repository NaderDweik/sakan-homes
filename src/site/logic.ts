// Pure filtering, pricing, floor-plan and viewing logic for Sakan Homes.
// Dates are ISO day strings (YYYY-MM-DD) handled in UTC so no timezone shifts a viewing day.
import { listings, VIEW_TIMES, RENT_RANGE, BUY_RANGE, type AreaId, type Kind, type Listing } from './content';

export const STORE = 'sakan-homes';
const DAY = 86400000;
export const DEFAULT_RATE = 7.9;
export const DEFAULT_YEARS = 25;
export const DEFAULT_DOWN = 20;
export const DEBT_RATIO = 0.4;

export type SortKey = 'price-asc' | 'price-desc' | 'size-desc' | 'newest';
export type Filters = { kind: Kind; area: AreaId | 'all'; beds: number; maxPrice: number; savedOnly: boolean; sort: SortKey };
export type Budget = { income: number; share: number };
export type Viewing = { id: string; propertyId: string; day: string; time: string; name: string; phone: string; notes: string };

const pad = (n: number) => String(n).padStart(2, '0');

export function parseDay(s: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(t) ? null : t;
}

export function fmtDay(t: number): string {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Today's date on the visitor's own calendar, as YYYY-MM-DD. */
export function localToday(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

export function rangeFor(kind: Kind) {
  return kind === 'rent' ? RENT_RANGE : BUY_RANGE;
}

export function defaultFilters(): Filters {
  return { kind: 'rent', area: 'all', beds: 0, maxPrice: RENT_RANGE.max, savedOnly: false, sort: 'price-asc' };
}

export function sortListings(list: Listing[], key: SortKey): Listing[] {
  const out = [...list];
  if (key === 'price-asc') out.sort((a, b) => a.price - b.price);
  else if (key === 'price-desc') out.sort((a, b) => b.price - a.price);
  else if (key === 'size-desc') out.sort((a, b) => b.sqm - a.sqm);
  else out.sort((a, b) => b.year - a.year);
  return out;
}

/** Applies every filter, then the chosen sort. `saved` holds favourite ids. */
export function filterListings(all: Listing[], f: Filters, saved: string[]): Listing[] {
  const picked = all.filter((l) => {
    if (l.kind !== f.kind) return false;
    if (f.area !== 'all' && l.area !== f.area) return false;
    if (f.beds > 0 && (f.beds >= 4 ? l.beds < 4 : l.beds !== f.beds)) return false;
    if (l.price > f.maxPrice) return false;
    if (f.savedOnly && !saved.includes(l.id)) return false;
    return true;
  });
  return sortListings(picked, f.sort);
}

export function findListing(id: string | null): Listing | undefined {
  return id ? listings.find((l) => l.id === id) : undefined;
}

/** Monthly mortgage using the standard annuity formula. */
export function mortgage(price: number, downPct: number, years: number, ratePct: number) {
  const loan = price * (1 - downPct / 100);
  const n = years * 12;
  const r = ratePct / 100 / 12;
  const monthly = r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
  return { loan, monthly, total: monthly * n, incomeNeeded: monthly / DEBT_RATIO };
}

export function maxRentFor(income: number, sharePct: number): number {
  return income * (sharePct / 100);
}

/** Does this listing fit the budget saved by the calculator? null when there is no budget yet. */
export function budgetVerdict(l: Listing, budget: Budget | null): boolean | null {
  if (!budget || budget.income <= 0) return null;
  if (l.kind === 'rent') return l.price <= maxRentFor(budget.income, budget.share);
  const m = mortgage(l.price, DEFAULT_DOWN, DEFAULT_YEARS, DEFAULT_RATE).monthly;
  return m <= budget.income * DEBT_RATIO;
}

export function parseNum(raw: string): number | null {
  const v = Number(String(raw).replace(/,/g, '').trim());
  return raw.trim() === '' || !Number.isFinite(v) ? null : v;
}

export type CalcError = 'required' | 'positive' | 'down' | 'years' | 'rate' | 'share';

export function validateBuy(v: { price: string; down: string; years: string; rate: string }) {
  const errors: Partial<Record<'price' | 'down' | 'years' | 'rate', CalcError>> = {};
  const price = parseNum(v.price);
  const down = parseNum(v.down);
  const years = parseNum(v.years);
  const rate = parseNum(v.rate);
  if (price === null) errors.price = 'required';
  else if (price <= 0) errors.price = 'positive';
  if (down === null) errors.down = 'required';
  else if (down < 0 || down > 90) errors.down = 'down';
  if (years === null) errors.years = 'required';
  else if (years < 1 || years > 30) errors.years = 'years';
  if (rate === null) errors.rate = 'required';
  else if (rate < 0 || rate > 20) errors.rate = 'rate';
  const ok = !Object.keys(errors).length;
  return { ok, errors, values: ok ? { price: price as number, down: down as number, years: years as number, rate: rate as number } : null };
}

export function validateRent(v: { income: string; share: string }) {
  const errors: Partial<Record<'income' | 'share', CalcError>> = {};
  const income = parseNum(v.income);
  const share = parseNum(v.share);
  if (income === null) errors.income = 'required';
  else if (income <= 0) errors.income = 'positive';
  if (share === null) errors.share = 'required';
  else if (share < 1 || share > 60) errors.share = 'share';
  const ok = !Object.keys(errors).length;
  return { ok, errors, values: ok ? { income: income as number, share: share as number } : null };
}

// ---- Floor plan: a simple layout generated from the bedroom count, drawn in a 400 x 300 box. ----
export type Room = { kind: 'living' | 'kitchen' | 'bath' | 'bed'; x: number; y: number; w: number; h: number; index: number };

export function planRooms(beds: number): Room[] {
  const n = Math.max(1, Math.min(4, beds));
  const rooms: Room[] = [
    { kind: 'living', x: 20, y: 20, w: 220, h: 130, index: 0 },
    { kind: 'kitchen', x: 240, y: 20, w: 140, h: 75, index: 0 },
    { kind: 'bath', x: 240, y: 95, w: 140, h: 55, index: 0 },
  ];
  const width = 360 / n;
  for (let i = 0; i < n; i++) rooms.push({ kind: 'bed', x: 20 + i * width, y: 150, w: width, h: 130, index: i + 1 });
  return rooms;
}

// ---- Viewings: 7 bookable days (Fridays closed), free-slot checks and phone validation. ----
export function bookableDays(todayIso: string, count = 7): string[] {
  const out: string[] = [];
  let t = (parseDay(todayIso) ?? Date.now()) + DAY;
  while (out.length < count) {
    if (new Date(t).getUTCDay() !== 5) out.push(fmtDay(t));
    t += DAY;
  }
  return out;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A slot is taken when someone else booked it (simulated: about one in four) or this device already did. */
export function slotTaken(propertyId: string, day: string, time: string, mine: Viewing[]): boolean {
  if (mine.some((v) => v.propertyId === propertyId && v.day === day && v.time === time)) return true;
  return hash(`${propertyId}|${day}|${time}`) % 4 === 0;
}

export function freeTimes(propertyId: string, day: string, mine: Viewing[]): string[] {
  return VIEW_TIMES.filter((t) => !slotTaken(propertyId, day, t, mine));
}

export function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-()]/g, '').replace(/^\+962/, '0').replace(/^00962/, '0');
}

export function validPhone(raw: string): boolean {
  return /^07[789]\d{7}$/.test(normalizePhone(raw));
}

export function validName(raw: string): boolean {
  return raw.trim().length >= 2;
}

// ---- Safe storage: every access is wrapped, so a blocked or full store never breaks the page. ----
export function loadKey<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${STORE}:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveKey(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(`${STORE}:${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function cleanIds(x: unknown): string[] {
  if (!Array.isArray(x)) return [];
  const known = new Set(listings.map((l) => l.id));
  return x.filter((v): v is string => typeof v === 'string' && known.has(v));
}

export function cleanViewings(x: unknown): Viewing[] {
  if (!Array.isArray(x)) return [];
  return x.filter((v): v is Viewing => !!v && typeof v === 'object' && typeof (v as Viewing).id === 'string' && typeof (v as Viewing).propertyId === 'string' && typeof (v as Viewing).day === 'string' && typeof (v as Viewing).time === 'string');
}

export function cleanBudget(x: unknown): Budget | null {
  if (!x || typeof x !== 'object') return null;
  const b = x as Budget;
  return Number.isFinite(b.income) && b.income > 0 && Number.isFinite(b.share) ? { income: b.income, share: b.share } : null;
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}
