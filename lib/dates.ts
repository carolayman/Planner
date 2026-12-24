export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysUntil2027 = (d = new Date()) => Math.max(0, Math.round((Date.UTC(2027, 0, 1) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000));
export function prettyDate(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  if (key === todayKey()) return 'Today';
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(y !== new Date().getFullYear() && { year: 'numeric' }) });
}

export const fromKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (key: string, n: number) => { const d = fromKey(key); d.setDate(d.getDate() + n); return todayKey(d); };
export const addMonths = (key: string, n: number) => { const d = fromKey(key); return todayKey(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
/** Weeks run Saturday to Friday. */
export const weekOf = (key: string) => { const start = addDays(key, -((fromKey(key).getDay() + 1) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(start, i)); };
/** Whole weeks covering the month that contains key. */
export function monthGrid(key: string) {
  const d = fromKey(key);
  const first = todayKey(new Date(d.getFullYear(), d.getMonth(), 1));
  const last = todayKey(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  const days = weekOf(first);
  while (days[days.length - 1] < last) days.push(...weekOf(addDays(days[days.length - 1], 1)));
  return days;
}
export const format = (key: string, options: Intl.DateTimeFormatOptions) => fromKey(key).toLocaleDateString('en-GB', options);
