// True monthly cost of a rental: the advertised rent plus the bills and the commute it leaves out. Pure, no DOM.
// Service fee and heating are Sakan's own estimates from the flat's size and facilities. Every figure can be changed.
import { listings, type AmenityId, type Listing } from '../../site/content';

export const WEEKS_PER_MONTH = 4.33;
export const CAR_PER_KM = 0.15;
export const SHARED: AmenityId[] = ['elevator', 'pool', 'gym', 'security', 'generator'];
export const MODES = ['car', 'bus', 'taxi'] as const;
export type CommuteMode = (typeof MODES)[number];

export interface Estimates { fee: number; heating: number }

/** Only rentals use this tool. Sales listings have their own calculator. */
export function rentals(): Listing[] {
  return listings.filter((l) => l.kind === 'rent');
}

export function estimates(l: Listing): Estimates {
  const shared = l.amenities.filter((a) => SHARED.includes(a)).length;
  return { fee: Math.round(l.sqm * 0.4 + shared * 5), heating: Math.round(l.sqm * 0.2) };
}

/** Water is a flat charge plus a little per person. */
export function waterMonthly(people: number): number {
  return 4 + 3 * people;
}

/** Car: distance both ways, per working day, at a fixed running cost per km. Taxi: fare per trip. Bus: monthly pass. */
export function commuteMonthly(mode: CommuteMode, km: number, days: number, fare: number): number {
  if (mode === 'car') return km * 2 * days * WEEKS_PER_MONTH * CAR_PER_KM;
  if (mode === 'taxi') return fare * 2 * days * WEEKS_PER_MONTH;
  return fare;
}

export interface CostInputs {
  people: number;
  fee: number;
  heating: number;
  mode: CommuteMode;
  km: number;
  days: number;
  fare: number;
}

export interface Breakdown {
  rent: number;
  fee: number;
  heating: number;
  water: number;
  commute: number;
  total: number;
  /** Everything above the advertised rent, in JOD a month. */
  extra: number;
  /** Extra as a share of the advertised rent, rounded to a whole percent. */
  extraPct: number;
}

export function trueCost(rent: number, i: CostInputs): Breakdown {
  const fee = Math.round(i.fee);
  const heating = Math.round(i.heating);
  const water = waterMonthly(i.people);
  const commute = Math.round(commuteMonthly(i.mode, i.km, i.days, i.fare));
  const extra = fee + heating + water + commute;
  return {
    rent,
    fee,
    heating,
    water,
    commute,
    total: rent + extra,
    extra,
    extraPct: rent > 0 ? Math.round((extra / rent) * 100) : 0,
  };
}

export const RANGES = {
  people: { min: 1, max: 8, whole: true },
  fee: { min: 0, max: 2000, whole: false },
  heating: { min: 0, max: 1000, whole: false },
  km: { min: 0, max: 150, whole: false },
  days: { min: 0, max: 7, whole: true },
  fare: { min: 0, max: 500, whole: false },
} as const;

export type NumField = keyof typeof RANGES;

/** Turns the raw form values into numbers. Each bad or blank field gets an error, and nothing is shown until all are good. */
export function validate(raw: Record<string, unknown>): { ok: boolean; errors: Partial<Record<NumField | 'mode', true>>; values: CostInputs | null } {
  const errors: Partial<Record<NumField | 'mode', true>> = {};
  const mode = raw.mode;
  if (typeof mode !== 'string' || !(MODES as readonly string[]).includes(mode)) errors.mode = true;
  const chosen = (MODES as readonly string[]).includes(String(mode)) ? (mode as CommuteMode) : 'car';
  // Only the fields the chosen commute uses are checked, so hidden fields never block the result.
  const needed: NumField[] = ['people', 'fee', 'heating'];
  if (chosen === 'car') needed.push('km', 'days');
  if (chosen === 'taxi') needed.push('fare', 'days');
  if (chosen === 'bus') needed.push('fare');
  const nums = { people: 0, fee: 0, heating: 0, km: 0, days: 0, fare: 0 } as Record<NumField, number>;
  for (const key of needed) {
    const r = RANGES[key];
    const text = String(raw[key] ?? '').replace(/,/g, '').trim();
    const v = text === '' ? NaN : Number(text);
    if (!Number.isFinite(v) || v < r.min || v > r.max || (r.whole && !Number.isInteger(v))) errors[key] = true;
    else nums[key] = v;
  }
  const ok = Object.keys(errors).length === 0;
  return {
    ok,
    errors,
    values: ok ? { people: nums.people, fee: nums.fee, heating: nums.heating, mode: chosen, km: nums.km, days: nums.days, fare: nums.fare } : null,
  };
}
