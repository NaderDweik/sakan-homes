// Rent or buy: the net cost of each option to a given year, counting the lost return on the cash tied up in a purchase.
// Pure, no DOM. Simplified on purpose: the renter invests the same upfront sum as the buyer pays,
// and monthly differences between mortgage and rent are not invested.

export interface RvbInputs {
  price: number;
  downPct: number;
  rate: number;
  term: number;
  closingPct: number;
  upkeepPct: number;
  sellPct: number;
  appreciation: number;
  rent: number;
  rentGrowth: number;
  returnPct: number;
}

export interface RvbPoint { year: number; rent: number; buy: number }

export const MAX_YEARS = 30;

export function monthlyPayment(loan: number, ratePct: number, termYears: number): number {
  if (loan <= 0) return 0;
  const n = termYears * 12;
  const r = ratePct / 1200;
  return r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
}

/** Loan balance after k monthly payments (standard amortisation). */
export function balanceAfter(loan: number, ratePct: number, termYears: number, k: number): number {
  const n = termYears * 12;
  if (k >= n) return 0;
  const r = ratePct / 1200;
  if (r === 0) return loan * (1 - k / n);
  const m = monthlyPayment(loan, ratePct, termYears);
  return loan * Math.pow(1 + r, k) - (m * (Math.pow(1 + r, k) - 1)) / r;
}

/** Net cost of each option at the end of each year from 1 to MAX_YEARS. Lower is cheaper. */
export function series(i: RvbInputs): RvbPoint[] {
  const loan = i.price * (1 - i.downPct / 100);
  const upfront = i.price * (i.downPct / 100) + i.price * (i.closingPct / 100);
  const m = monthlyPayment(loan, i.rate, i.term);
  const out: RvbPoint[] = [];
  for (let y = 1; y <= MAX_YEARS; y++) {
    // Buyer: cash out (upfront, payments, upkeep) minus cash back on sale (price after selling costs, less the loan).
    const paid = m * 12 * Math.min(y, i.term);
    const upkeep = i.price * (i.upkeepPct / 100) * y;
    const priceY = i.price * Math.pow(1 + i.appreciation / 100, y);
    const sale = priceY * (1 - i.sellPct / 100) - balanceAfter(loan, i.rate, i.term, 12 * y);
    const buy = upfront + paid + upkeep - sale;
    // Renter: rent paid, less what the same upfront sum earns invested.
    const g = i.rentGrowth / 100;
    const rentPaid = g === 0 ? 12 * i.rent * y : 12 * i.rent * ((Math.pow(1 + g, y) - 1) / g);
    const gain = upfront * (Math.pow(1 + i.returnPct / 100, y) - 1);
    const rent = rentPaid - gain;
    out.push({ year: y, rent, buy });
  }
  return out;
}

/** First year in which buying is no dearer than renting, or null if renting stays cheaper. */
export function breakEven(points: RvbPoint[]): number | null {
  const hit = points.find((p) => p.buy <= p.rent);
  return hit ? hit.year : null;
}

export const RANGES = {
  price: { min: 30000, max: 1000000 },
  downPct: { min: 0, max: 100 },
  rate: { min: 0, max: 20 },
  term: { min: 5, max: 30 },
  closingPct: { min: 0, max: 10 },
  upkeepPct: { min: 0, max: 5 },
  sellPct: { min: 0, max: 10 },
  appreciation: { min: -5, max: 15 },
  rent: { min: 50, max: 5000 },
  rentGrowth: { min: -5, max: 15 },
  returnPct: { min: 0, max: 20 },
} as const;

export type RvbField = keyof typeof RANGES;

export function validate(raw: Record<string, unknown>): { ok: boolean; errors: Partial<Record<RvbField, true>>; values: RvbInputs | null } {
  const errors: Partial<Record<RvbField, true>> = {};
  const nums = {} as Record<RvbField, number>;
  for (const key of Object.keys(RANGES) as RvbField[]) {
    const r = RANGES[key];
    const text = String(raw[key] ?? '').replace(/,/g, '').trim();
    const v = text === '' ? NaN : Number(text);
    const whole = key === 'term';
    if (!Number.isFinite(v) || v < r.min || v > r.max || (whole && !Number.isInteger(v))) errors[key] = true;
    else nums[key] = v;
  }
  const ok = Object.keys(errors).length === 0;
  return { ok, errors, values: ok ? (nums as RvbInputs) : null };
}
