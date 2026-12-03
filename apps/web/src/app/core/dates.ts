/** Czyste funkcje dat. API i front wymieniają się napisami `YYYY-MM-DD`. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Lokalna północ, bo na takich datach pracuje datepicker. */
export function fromIso(date: string): Date {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function toIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isWorkday(date: Date): boolean {
  return date.getDay() !== 0 && date.getDay() !== 6;
}

/** `date` lub najbliższy kolejny dzień roboczy. */
export function nextWorkday(date: string): string {
  const result = fromIso(date);
  while (!isWorkday(result)) result.setDate(result.getDate() + 1);
  return toIso(result);
}

/** Czy datę z adresu URL można pokazać: poprawna, w oknie rezerwacji i robocza. */
export function isBookable(date: string | undefined, min: string, max: string): date is string {
  return (
    date !== undefined &&
    ISO_DATE.test(date) &&
    toIso(fromIso(date)) === date &&
    date >= min &&
    date <= max &&
    isWorkday(fromIso(date))
  );
}

const LONG = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });

export function formatDay(date: string): string {
  return LONG.format(fromIso(date));
}
