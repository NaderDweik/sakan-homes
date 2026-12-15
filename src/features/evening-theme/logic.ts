// Evening theme: which palette to show. Pure, no DOM.
// A choice the visitor made wins. Without one, the device's own light or dark setting is followed.
export type Theme = 'light' | 'dark';

/** Accepts only the two saved values; anything else counts as "no choice". */
export function cleanTheme(x: unknown): Theme | null {
  return x === 'light' || x === 'dark' ? x : null;
}

export function resolveTheme(saved: unknown, systemDark: boolean): Theme {
  const choice = cleanTheme(saved);
  if (choice) return choice;
  return systemDark ? 'dark' : 'light';
}

export function nextTheme(current: Theme): Theme {
  return current === 'dark' ? 'light' : 'dark';
}
