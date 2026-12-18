// Viewing checklist: what the visitor noted about each flat on the day. Pure, no DOM.
// Ratings are whole numbers 0 (not checked) to 5 (excellent). Notes are plain text, capped in length.
export const ASPECTS = ['water', 'sun', 'noise'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const MAX_NOTES = 500;

export interface Check {
  water: number;
  sun: number;
  noise: number;
  score: number;
  notes: string;
  /** Day the entry was last changed, YYYY-MM-DD on the visitor's own calendar. */
  updated: string;
}
export type Checks = Record<string, Check>;

export function cleanRating(x: unknown): number {
  const n = typeof x === 'number' ? x : Number.parseInt(String(x), 10);
  if (!Number.isFinite(n)) return 0;
  return Math.min(5, Math.max(0, Math.round(n)));
}

/** Keeps the text the visitor typed, minus control characters, trimmed and capped. */
export function cleanNotes(x: unknown): string {
  if (typeof x !== 'string') return '';
  return x.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, MAX_NOTES);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Only entries for known flats survive, and every field is cleaned. Anything else is dropped. */
export function cleanChecks(x: unknown, knownIds: string[]): Checks {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const known = new Set(knownIds);
  const out: Checks = {};
  for (const [id, raw] of Object.entries(x as Record<string, unknown>)) {
    if (!known.has(id) || !raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const c: Check = {
      water: cleanRating(r.water),
      sun: cleanRating(r.sun),
      noise: cleanRating(r.noise),
      score: cleanRating(r.score),
      notes: cleanNotes(r.notes),
      updated: typeof r.updated === 'string' && DAY.test(r.updated) ? r.updated : '',
    };
    if (isTouched(c)) out[id] = c;
  }
  return out;
}

export function emptyCheck(): Check {
  return { water: 0, sun: 0, noise: 0, score: 0, notes: '', updated: '' };
}

export function isTouched(c: Check): boolean {
  return c.water > 0 || c.sun > 0 || c.noise > 0 || c.score > 0 || c.notes.length > 0;
}

/** Average of the rated aspects only. Null when nothing has been rated yet. */
export function averageOf(c: Check): number | null {
  const rated = ASPECTS.map((a) => c[a]).filter((v) => v > 0);
  if (rated.length === 0) return null;
  return rated.reduce((s, v) => s + v, 0) / rated.length;
}

/** Returns a new map with one flat changed. An entry that ends up empty is removed. */
export function updateCheck(all: Checks, id: string, patch: Partial<Check>, today: string): Checks {
  const merged: Check = { ...emptyCheck(), ...all[id], ...patch };
  const cleaned: Check = {
    water: cleanRating(merged.water),
    sun: cleanRating(merged.sun),
    noise: cleanRating(merged.noise),
    score: cleanRating(merged.score),
    notes: cleanNotes(merged.notes),
    updated: DAY.test(today) ? today : '',
  };
  const next = { ...all };
  if (isTouched(cleaned)) next[id] = cleaned;
  else delete next[id];
  return next;
}

/** Flats with a checklist, best overall score first, then best average, then name order. */
export function ranked(all: Checks): { id: string; check: Check; average: number | null }[] {
  return Object.entries(all)
    .map(([id, check]) => ({ id, check, average: averageOf(check) }))
    .sort((a, b) => b.check.score - a.check.score || (b.average ?? 0) - (a.average ?? 0) || a.id.localeCompare(b.id));
}
