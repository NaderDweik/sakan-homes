// Neighbourhood matcher: six priorities, each rated 0 to 3, rank the Amman areas. Pure, no DOM.
// Area scores are Sakan's own rough 0 to 5 ratings from agent walks, not measured data.
import { areas, type AreaId } from '../../site/content';

export const FACTORS = ['value', 'quiet', 'green', 'lively', 'walk', 'family'] as const;
export type Factor = (typeof FACTORS)[number];
export type Priorities = Record<Factor, number>;
export type Ranked = { id: AreaId; score: number; reasons: Factor[] };

export const AREA_SCORES: Record<AreaId, Record<Factor, number>> = {
  abdoun: { value: 1, quiet: 5, green: 3, lively: 3, walk: 3, family: 4 },
  sweifieh: { value: 3, quiet: 2, green: 1, lively: 5, walk: 5, family: 3 },
  jabal: { value: 4, quiet: 3, green: 2, lively: 4, walk: 5, family: 2 },
  dabouq: { value: 2, quiet: 5, green: 5, lively: 1, walk: 1, family: 5 },
  shmeisani: { value: 2, quiet: 2, green: 1, lively: 4, walk: 3, family: 2 },
  khalda: { value: 3, quiet: 3, green: 2, lively: 3, walk: 2, family: 4 },
  rabieh: { value: 4, quiet: 4, green: 3, lively: 2, walk: 2, family: 3 },
  deir: { value: 2, quiet: 4, green: 4, lively: 2, walk: 2, family: 4 },
};

/** Any input becomes a whole number from 0 to 3. Junk or missing values count as 0. */
export function clampLevel(v: unknown): number {
  const n = typeof v === 'number' ? v : Number.parseFloat(String(v));
  if (!Number.isFinite(n)) return 0;
  return Math.min(3, Math.max(0, Math.round(n)));
}

export function readPriorities(src: Record<string, unknown>): Priorities {
  return Object.fromEntries(FACTORS.map((f) => [f, clampLevel(src[f])])) as Priorities;
}

/**
 * Ranks every area by how well it meets the priorities (score 0 to 100).
 * Returns nothing when no priority is above 0, because there is nothing to match.
 * Reasons list up to the priorities where the area scores 4 or 5, most important first.
 */
export function matchAreas(p: Priorities): Ranked[] {
  const total = FACTORS.reduce((sum, f) => sum + p[f], 0);
  if (total === 0) return [];
  const order = new Map(FACTORS.map((f, i) => [f, i]));
  const ranked = areas.map(({ id }) => {
    const sc = AREA_SCORES[id];
    const weighted = FACTORS.reduce((sum, f) => sum + p[f] * sc[f], 0);
    const reasons = FACTORS.filter((f) => p[f] > 0 && sc[f] >= 4)
      .sort((a, b) => p[b] - p[a] || (order.get(a) ?? 0) - (order.get(b) ?? 0))
      .slice(0, 2);
    return { id, score: Math.round((weighted / (total * 5)) * 100), reasons };
  });
  return ranked.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}
