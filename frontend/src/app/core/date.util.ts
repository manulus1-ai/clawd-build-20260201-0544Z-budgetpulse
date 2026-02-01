export function startOfWeekUtc(ts: number): number {
  const d = new Date(ts);
  // Monday-start week.
  const day = d.getUTCDay(); // 0 Sun .. 6 Sat
  const diffToMonday = (day + 6) % 7;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - diffToMonday);
  monday.setUTCHours(0, 0, 0, 0);
  return monday.getTime();
}

export function endOfWeekUtc(weekStartTs: number): number {
  return weekStartTs + 7 * 24 * 60 * 60 * 1000;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function formatMoney(cents: number, currency = 'USD'): string {
  const abs = Math.abs(cents);
  const sign = cents < 0 ? '-' : '';
  const val = abs / 100;
  try {
    return sign + new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(val);
  } catch {
    return `${sign}${val.toFixed(2)} ${currency}`;
  }
}
