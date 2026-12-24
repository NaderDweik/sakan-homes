// Flatmate split: share the rent and bills between flatmates. A share of the rent is split equally for shared rooms,
// and the rest by private room size. Bills are split equally. Money is whole dinars; rounding keeps the total exact. Pure, no DOM.

export const LIMITS = { rentMin: 50, rentMax: 5000, billsMax: 1000, sqmMin: 4, sqmMax: 60, peopleMin: 2, peopleMax: 5, nameMax: 20 } as const;
export const DEFAULT_SHARED_PCT = 30;

export type SplitError = 'required' | 'number' | 'range';
export type Parsed = { ok: true; value: number } | { ok: false; error: SplitError };

export interface Person { name: string; sqm: number }

/** Reads a whole number typed by a visitor. Blank is allowed only when `blankIs` is given. */
export function parseWhole(raw: string, min: number, max: number, blankIs?: number): Parsed {
  const s = (raw ?? '').trim();
  if (s === '') return blankIs === undefined ? { ok: false, error: 'required' } : { ok: true, value: blankIs };
  if (!/^\d+$/.test(s)) return { ok: false, error: 'number' };
  const v = Number(s);
  if (v < min || v > max) return { ok: false, error: 'range' };
  return { ok: true, value: v };
}

/**
 * Whole dinars each person pays. Rent: `sharedPct` percent is split equally, the rest by room size.
 * Bills: split equally. Each person's amount is rounded with the largest-remainder method, so the amounts add up to rent + bills exactly.
 */
export function splitCosts(rent: number, bills: number, sharedPct: number, people: Person[]): number[] {
  const n = people.length;
  if (n === 0) return [];
  const pct = Math.min(100, Math.max(0, sharedPct)) / 100;
  const sqmSum = people.reduce((s, p) => s + Math.max(0, p.sqm), 0);
  const raw = people.map((p) => {
    const equal = (rent * pct) / n;
    const byRoom = sqmSum > 0 ? (rent * (1 - pct) * Math.max(0, p.sqm)) / sqmSum : (rent * (1 - pct)) / n;
    return equal + byRoom + bills / n;
  });
  const total = rent + bills;
  const floors = raw.map((x) => Math.floor(x));
  let left = total - floors.reduce((s, x) => s + x, 0);
  const order = raw
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  const out = [...floors];
  for (let k = 0; left > 0 && k < order.length; k++, left--) out[order[k].i] += 1;
  return out;
}
