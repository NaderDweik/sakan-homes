// Moving planner: tasks counted back from moving day. Pure, no DOM.
// Dates are calendar days (YYYY-MM-DD). They are added in UTC so no time zone can move a day.
import { parseDay, fmtDay } from '../../site/logic';


export const MAX_AHEAD_DAYS = 730;
export const MAX_DONE = 20;

/** Tasks in days before moving day. Zero is moving day; negative is after the move. */
export const TASK_OFFSETS = [
  { id: 'quotes', days: 60 },
  { id: 'notice', days: 45 },
  { id: 'building', days: 30 },
  { id: 'address', days: 21 },
  { id: 'sort', days: 14 },
  { id: 'packing', days: 10 },
  { id: 'services', days: 7 },
  { id: 'confirm', days: 3 },
  { id: 'essentials', days: 2 },
  { id: 'fridge', days: 1 },
  { id: 'meters', days: 0 },
  { id: 'handover', days: 0 },
  { id: 'deposit', days: -30 },
] as const;

export type TaskId = (typeof TASK_OFFSETS)[number]['id'];
export type TaskState = 'upcoming' | 'due' | 'passed';
export type DayError = 'required' | 'format' | 'past' | 'far';

const DAY_MS = 86400000;

/** parseDay accepts 2027-02-30 and rolls it over, so a date is real only if it formats back to the same text. */
const realDay = (s: string): number | null => {
  const t = parseDay(s);
  return t !== null && fmtDay(t) === s ? t : null;
};

/** Adds whole days to a YYYY-MM-DD date. Returns null when the input is not a date. */
export function addDays(iso: string, n: number): string | null {
  const t = realDay(iso);
  return t === null ? null : fmtDay(t + n * DAY_MS);
}

/** Whole calendar days from one date to another (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const a = realDay(from);
  const b = realDay(to);
  if (a === null || b === null) return 0;
  return Math.round((b - a) / DAY_MS);
}

export function checkMovingDay(raw: string, today: string): { ok: true; value: string } | { ok: false; error: DayError } {
  const s = (raw ?? '').trim();
  if (s === '') return { ok: false, error: 'required' };
  if (realDay(s) === null) return { ok: false, error: 'format' };
  const ahead = daysBetween(today, s);
  if (ahead < 0) return { ok: false, error: 'past' };
  if (ahead > MAX_AHEAD_DAYS) return { ok: false, error: 'far' };
  return { ok: true, value: s };
}

export interface PlannedTask {
  id: TaskId;
  due: string;
  /** Days before moving day. Negative means after the move. */
  daysBefore: number;
  state: TaskState;
  done: boolean;
}

/** Every task with its due date, earliest first. A task is "passed" when its date is before today and it is not done. */
export function planFor(movingDay: string, today: string, done: string[]): PlannedTask[] {
  const doneSet = new Set(done);
  return TASK_OFFSETS.map((t, i) => ({ t, i, due: addDays(movingDay, -t.days) ?? movingDay }))
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.i - b.i))
    .map(({ t, due }) => {
      const isDone = doneSet.has(t.id);
      const state: TaskState = due < today ? 'passed' : due === today ? 'due' : 'upcoming';
      return { id: t.id, due, daysBefore: t.days, state, done: isDone };
    });
}

export interface SavedMoving { day: string; done: TaskId[] }

const TASK_IDS: string[] = TASK_OFFSETS.map((t) => t.id);

/** Keeps only a real date and known task ids. Anything else is dropped. */
export function cleanMoving(x: unknown): SavedMoving | null {
  if (!x || typeof x !== 'object') return null;
  const r = x as Record<string, unknown>;
  if (typeof r.day !== 'string' || realDay(r.day) === null) return null;
  const done = Array.isArray(r.done)
    ? [...new Set(r.done.filter((id): id is TaskId => typeof id === 'string' && TASK_IDS.includes(id)))].slice(0, MAX_DONE)
    : [];
  return { day: r.day, done };
}
