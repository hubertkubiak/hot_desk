import { beforeEach, describe, expect, it } from 'vitest';
import { insertBookings } from '../src/seed.js';
import { setup, TODAY } from './helpers.js';

let ctx: ReturnType<typeof setup>;
beforeEach(() => {
  ctx = setup();
});

const withCode = (code: string) => expect.objectContaining({ code });

describe('BR-1: okno rezerwacji dziś … dziś + 14', () => {
  it.each([TODAY, '2026-03-16'])('przyjmuje datę graniczną %s', (date) => {
    expect(ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), date)).toMatchObject({
      deskCode: 'A-103',
      date,
      status: 'active',
    });
  });

  it.each(['2026-02-27', '2026-03-17'])('odrzuca %s', (date) => {
    expect(() => ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), date)).toThrow(
      withCode('DATE_OUT_OF_RANGE'),
    );
  });
});

describe('BR-2: tylko dni robocze', () => {
  it.each(['2026-03-07', '2026-03-08'])('odrzuca weekend %s', (date) => {
    expect(() => ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), date)).toThrow(
      withCode('DATE_WEEKEND'),
    );
  });
});

describe('BR-3: jedno biurko, jedna aktywna rezerwacja na dzień', () => {
  it('odrzuca zajęte biurko', () => {
    expect(() => ctx.bookings.create(ctx.anna, ctx.deskId('A-102'), TODAY)).toThrow(
      withCode('DESK_TAKEN'),
    );
  });

  it('anulowana rezerwacja zwalnia biurko', () => {
    const { id } = ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), TODAY);
    ctx.bookings.cancel(ctx.anna, id);
    expect(() => ctx.bookings.create(ctx.admin, ctx.deskId('A-103'), TODAY)).not.toThrow();
  });

  it('pilnuje tego także indeks w bazie', () => {
    expect(() =>
      insertBookings(ctx.db, [{ deskCode: 'A-102', userEmail: 'anna@hotdesk.test', date: TODAY }]),
    ).toThrow(/UNIQUE/);
  });
});

describe('BR-4: jedna aktywna rezerwacja użytkownika na dzień', () => {
  it('odrzuca drugie biurko tego samego dnia, ale nie innego', () => {
    ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), TODAY);
    expect(() => ctx.bookings.create(ctx.anna, ctx.deskId('A-104'), TODAY)).toThrow(
      withCode('USER_HAS_BOOKING'),
    );
    expect(() => ctx.bookings.create(ctx.anna, ctx.deskId('A-104'), '2026-03-03')).not.toThrow();
  });

  it('pilnuje tego także indeks w bazie', () => {
    ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), TODAY);
    expect(() =>
      insertBookings(ctx.db, [{ deskCode: 'A-104', userEmail: 'anna@hotdesk.test', date: TODAY }]),
    ).toThrow(/UNIQUE/);
  });
});

describe('BR-5: anulowanie', () => {
  it('pracownik nie anuluje cudzej rezerwacji, a admin tak', () => {
    const { id } = ctx.bookings.create(ctx.piotr, ctx.deskId('A-103'), '2026-03-05');
    expect(() => ctx.bookings.cancel(ctx.anna, id)).toThrow(withCode('FORBIDDEN'));
    ctx.bookings.cancel(ctx.admin, id);
    expect(ctx.bookings.listForDate('2026-03-05')).toHaveLength(0);
  });

  it('dzisiejszą da się anulować, wczorajszej już nie', () => {
    const { id } = ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), TODAY);
    ctx.clock.freeze('2026-03-03');
    expect(() => ctx.bookings.cancel(ctx.anna, id)).toThrow(withCode('BOOKING_IN_PAST'));
    expect(() => ctx.bookings.cancel(ctx.admin, id)).toThrow(withCode('BOOKING_IN_PAST'));
    ctx.clock.freeze(TODAY);
    expect(() => ctx.bookings.cancel(ctx.anna, id)).not.toThrow();
  });

  it('drugie anulowanie zwraca NOT_FOUND', () => {
    const { id } = ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), TODAY);
    ctx.bookings.cancel(ctx.anna, id);
    expect(() => ctx.bookings.cancel(ctx.anna, id)).toThrow(withCode('NOT_FOUND'));
  });
});

describe('BR-6: dezaktywacja biurka', () => {
  it('anuluje dzisiejsze i przyszłe rezerwacje, a historię zostawia', () => {
    insertBookings(ctx.db, [
      { deskCode: 'A-103', userEmail: 'anna@hotdesk.test', date: '2026-02-27' },
      { deskCode: 'A-103', userEmail: 'anna@hotdesk.test', date: TODAY },
      { deskCode: 'A-103', userEmail: 'piotr@hotdesk.test', date: '2026-03-04' },
    ]);
    const id = ctx.deskId('A-103');
    expect(ctx.desks.listForAdmin().find((d) => d.id === id)?.futureBookings).toBe(2);

    expect(ctx.desks.update(id, { isActive: false })).toMatchObject({
      isActive: false,
      cancelledBookings: 2,
    });
    expect(ctx.bookings.listMine(ctx.anna.id).map((b) => b.date)).toEqual(['2026-02-27']);
  });

  it('inne zmiany biurka nie ruszają rezerwacji', () => {
    expect(ctx.desks.update(ctx.deskId('A-102'), { hasMonitor: true })).toMatchObject({
      cancelledBookings: 0,
    });
    expect(ctx.bookings.listForDate(TODAY)).toHaveLength(3);
  });
});

describe('BR-7: nieaktywne biurka', () => {
  it('nie ma ich na liście i nie da się ich zarezerwować', () => {
    const { items, total } = ctx.desks.list(ctx.anna.id, { date: TODAY, page: 1, pageSize: 50 });
    expect(total).toBe(23);
    expect(items.map((d) => d.code)).not.toContain('C-308');
    expect(() => ctx.bookings.create(ctx.anna, ctx.deskId('C-308'), TODAY)).toThrow(
      withCode('NOT_FOUND'),
    );
  });
});

describe('moje rezerwacje', () => {
  it('obejmują 30 dni historii', () => {
    insertBookings(ctx.db, [
      { deskCode: 'A-103', userEmail: 'anna@hotdesk.test', date: '2026-01-30' },
      { deskCode: 'A-103', userEmail: 'anna@hotdesk.test', date: '2026-01-31' },
    ]);
    expect(ctx.bookings.listMine(ctx.anna.id).map((b) => b.date)).toEqual(['2026-01-31']);
  });
});
