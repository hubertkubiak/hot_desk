/** Jedyne źródło „dziś” w API. W testach datę można zamrozić. */
export class Clock {
  #frozen: string | null = null;
  readonly #format: Intl.DateTimeFormat;

  constructor(timeZone = 'Europe/Warsaw') {
    // Locale sv-SE formatuje datę jako YYYY-MM-DD.
    this.#format = new Intl.DateTimeFormat('sv-SE', { timeZone });
  }

  today(): string {
    return this.#frozen ?? this.#format.format(new Date());
  }

  freeze(date: string | null): void {
    this.#frozen = date;
  }
}
