// Lease explainer: which clauses the visitor opened, the questions that follow, and keyboard moves. Pure, no DOM.

/** Opens or closes one clause. Returns a new list, never changes the one it was given. */
export function toggle(opened: string[], id: string): string[] {
  return opened.includes(id) ? opened.filter((x) => x !== id) : [...opened, id];
}

/** The opened clauses in lease order, not in the order they were tapped. Unknown ids are ignored. */
export function openedClauses<T extends { id: string }>(clauses: T[], opened: string[]): T[] {
  return clauses.filter((c) => opened.includes(c.id));
}

/** Up and down move between clause headings; Home and End go to the ends. Null when the key is not a move. */
export function focusStep(current: number, key: string, count: number): number | null {
  if (count <= 0 || current < 0 || current >= count) return null;
  switch (key) {
    case 'ArrowDown': return Math.min(current + 1, count - 1);
    case 'ArrowUp': return Math.max(current - 1, 0);
    case 'Home': return 0;
    case 'End': return count - 1;
    default: return null;
  }
}
