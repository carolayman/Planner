/**
 * Planner extras (repeats, habits, Top 3, notes, mood). Stored in the existing IndexedDB `meta`
 * table, so no schema change. They stay on this device and are included in backups.
 */
export type Every = 'day' | 'week' | 'month';
export type Routine = { every: Every; from: string; done: string[] };
export type Habit = { id: string; name: string; done: string[] };
export type DayNote = { mood: string; text: string };
export type Extras = { routines: Record<string, Routine>; habits: Habit[]; top3: Record<string, string[]>; notes: Record<string, DayNote> };

export const PREFIX = 'x:';
export const emptyExtras = (): Extras => ({ routines: {}, habits: [], top3: {}, notes: {} });

export function readExtras(rows: { key: string; value: string }[]): Extras {
  const out: Record<string, unknown> = emptyExtras();
  for (const row of rows) {
    const name = row.key.slice(PREFIX.length);
    if (row.key.startsWith(PREFIX) && name in out) { try { out[name] = JSON.parse(row.value); } catch { /* keep the empty default */ } }
  }
  return out as Extras;
}

export function occursOn(r: Routine, day: string) {
  if (day < r.from) return false;
  if (r.every === 'day') return true;
  const [fy, fm, fd] = r.from.split('-').map(Number);
  const [y, m, d] = day.split('-').map(Number);
  if (r.every === 'week') return new Date(fy, fm - 1, fd).getDay() === new Date(y, m - 1, d).getDay();
  // A routine set on the 31st lands on the last day of shorter months.
  return d === Math.min(fd, new Date(y, m, 0).getDate());
}

export const flip = (list: string[], value: string) => list.includes(value) ? list.filter(v => v !== value) : [...list, value];
