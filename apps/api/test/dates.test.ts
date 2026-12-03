import { describe, expect, it, vi } from 'vitest';
import { Clock } from '../src/domain/clock.js';
import { addDays, addWorkdays, isIsoDate, isWeekend, nextWorkday } from '../src/domain/dates.js';

describe('daty', () => {
  it.each([
    ['2026-03-02', true],
    ['2028-02-29', true],
    ['2026-02-29', false],
    ['2026-02-30', false],
    ['2026-13-01', false],
    ['02.03.2026', false],
    ['', false],
  ])('isIsoDate(%j) → %s', (value, expected) => {
    expect(isIsoDate(value)).toBe(expected);
  });

  it('addDays przechodzi przez miesiąc, rok i zmianę czasu', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it.each([
    ['2026-03-06', false],
    ['2026-03-07', true],
    ['2026-03-08', true],
    ['2026-03-09', false],
  ])('isWeekend(%s) → %s', (date, expected) => {
    expect(isWeekend(date)).toBe(expected);
  });

  it('nextWorkday przeskakuje weekend, a dzień roboczy zostawia', () => {
    expect(nextWorkday('2026-03-07')).toBe('2026-03-09');
    expect(nextWorkday('2026-03-08')).toBe('2026-03-09');
    expect(nextWorkday('2026-03-06')).toBe('2026-03-06');
  });

  it('addWorkdays liczy tylko dni robocze', () => {
    expect(addWorkdays('2026-03-06', 1)).toBe('2026-03-09');
    expect(addWorkdays('2026-03-07', 0)).toBe('2026-03-09');
  });
});

describe('Clock', () => {
  it('liczy „dziś” w strefie biura, a nie w UTC', () => {
    vi.useFakeTimers({ now: new Date('2026-03-01T23:30:00Z') });
    expect(new Clock('Europe/Warsaw').today()).toBe('2026-03-02');
    expect(new Clock('UTC').today()).toBe('2026-03-01');
    vi.useRealTimers();
  });

  it('da się zamrozić i odmrozić', () => {
    const clock = new Clock();
    clock.freeze('2020-01-01');
    expect(clock.today()).toBe('2020-01-01');
    clock.freeze(null);
    expect(clock.today()).not.toBe('2020-01-01');
  });
});
