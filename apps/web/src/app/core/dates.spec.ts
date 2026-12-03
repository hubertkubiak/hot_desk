import { formatDay, fromIso, isBookable, isWorkday, nextWorkday, toIso } from './dates';

describe('dates', () => {
  it('fromIso i toIso są odwrotne i nie gubią dnia w strefie lokalnej', () => {
    for (const date of ['2026-03-02', '2026-03-29', '2026-12-31']) {
      expect(toIso(fromIso(date))).toBe(date);
    }
  });

  it('isWorkday odrzuca sobotę i niedzielę', () => {
    expect(isWorkday(fromIso('2026-03-06'))).toBe(true);
    expect(isWorkday(fromIso('2026-03-07'))).toBe(false);
    expect(isWorkday(fromIso('2026-03-08'))).toBe(false);
  });

  it('nextWorkday przeskakuje weekend, także przez granicę miesiąca', () => {
    expect(nextWorkday('2026-03-02')).toBe('2026-03-02');
    expect(nextWorkday('2026-02-28')).toBe('2026-03-02');
  });

  it.each([
    ['2026-03-02', true],
    ['2026-03-16', true],
    ['2026-03-01', false],
    ['2026-03-17', false],
    ['2026-03-07', false],
    ['2026-03-32', false],
    ['jutro', false],
    [undefined, false],
  ])('isBookable(%s) → %s', (date, expected) => {
    expect(isBookable(date, '2026-03-02', '2026-03-16')).toBe(expected);
  });

  it('formatDay mówi po polsku', () => {
    expect(formatDay('2026-03-02')).toBe('poniedziałek, 2 marca');
  });
});
