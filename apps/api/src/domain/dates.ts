/** Daty biznesowe to napisy `YYYY-MM-DD`. Liczymy je w UTC, żeby uniknąć zmian czasu. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const BOOKING_WINDOW_DAYS = 14;

const toUtc = (date: string) => new Date(`${date}T00:00:00Z`);
const toIso = (date: Date) => date.toISOString().slice(0, 10);

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = toUtc(value);
  // Odrzuca daty typu 2026-02-30, które Date „przewija” na marzec.
  return !Number.isNaN(parsed.getTime()) && toIso(parsed) === value;
}

export function addDays(date: string, days: number): string {
  const result = toUtc(date);
  result.setUTCDate(result.getUTCDate() + days);
  return toIso(result);
}

export function isWeekend(date: string): boolean {
  const day = toUtc(date).getUTCDay();
  return day === 0 || day === 6;
}

/** Zwraca `date` lub najbliższy kolejny dzień roboczy. */
export function nextWorkday(date: string): string {
  let result = date;
  while (isWeekend(result)) result = addDays(result, 1);
  return result;
}

/** `count`-ty dzień roboczy po pierwszym dniu roboczym nie wcześniejszym niż `date`. */
export function addWorkdays(date: string, count: number): string {
  let result = nextWorkday(date);
  for (let i = 0; i < count; i++) result = nextWorkday(addDays(result, 1));
  return result;
}
