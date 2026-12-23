export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysUntil2027 = (d = new Date()) => Math.max(0, Math.round((Date.UTC(2027, 0, 1) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000));
export function prettyDate(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  if (key === todayKey()) return 'Today';
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(y !== new Date().getFullYear() && { year: 'numeric' }) });
}
