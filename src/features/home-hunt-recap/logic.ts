// Home hunt recap: counts the visitor's own viewings, areas and kept flats for one calendar year. Pure, no DOM.
// Only the property and the day of a viewing are read. Names, phone numbers and notes never reach the card.

export interface Recap {
  year: number;
  viewings: number;
  areas: { id: string; count: number }[];
  kept: number;
  /** True when there is nothing of the visitor's own yet: the card then shows labelled sample numbers. */
  sample: boolean;
}

/** The current year and the one before, read from the visitor's clock when called. */
export function yearChoices(now: Date): [number, number] {
  return [now.getFullYear(), now.getFullYear() - 1];
}

/** Counts this year's viewings per area and the flats kept. Unknown properties and bad dates are ignored. */
export function buildRecap(
  year: number,
  viewings: { propertyId: string; day: string }[],
  saved: string[],
  areaOf: Record<string, string>,
  opts: { thisYear?: number; today?: string } = {},
): Recap {
  const known = (id: string) => Object.prototype.hasOwnProperty.call(areaOf, id);
  // Only viewings whose day has come. Saved flats have no date, so they count for the current year only.
  const inYear = viewings.filter((v) => /^\d{4}-\d{2}-\d{2}$/.test(v.day) && Number(v.day.slice(0, 4)) === year && (opts.today === undefined || v.day <= opts.today));
  const counts = new Map<string, number>();
  for (const v of inYear) {
    if (!known(v.propertyId)) continue;
    const area = areaOf[v.propertyId];
    counts.set(area, (counts.get(area) ?? 0) + 1);
  }
  const areas = [...counts]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  const kept = year === (opts.thisYear ?? year) ? new Set(saved.filter(known)).size : 0;
  return { year, viewings: inYear.length, areas, kept, sample: inYear.length === 0 && kept === 0 };
}

/** Labelled sample numbers, shown only when the visitor has nothing of their own yet. */
export function sampleRecap(year: number): Recap {
  return {
    year,
    viewings: 4,
    areas: [{ id: 'abdoun', count: 2 }, { id: 'sweifieh', count: 1 }, { id: 'jabal', count: 1 }],
    kept: 3,
    sample: true,
  };
}

/** The bar width of each area, as a share of the busiest area, between 0 and 1. */
export function barShares(areas: { count: number }[]): number[] {
  const top = Math.max(1, ...areas.map((a) => a.count));
  return areas.map((a) => a.count / top);
}
