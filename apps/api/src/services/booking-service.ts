import type { Db } from '../db.js';
import type { Clock } from '../domain/clock.js';
import { addDays, BOOKING_WINDOW_DAYS, isWeekend } from '../domain/dates.js';
import { errors } from '../domain/errors.js';
import type { AdminBooking, Booking, BookingWithDesk, User } from '../domain/types.js';

const HISTORY_DAYS = 30;

const BOOKING_COLUMNS = `
  b.id, b.desk_id AS deskId, b.user_id AS userId, b.date, b.status, b.created_at AS createdAt,
  d.code AS deskCode, d.floor`;

export class BookingService {
  readonly #db: Db;
  readonly #clock: Clock;

  constructor(db: Db, clock: Clock) {
    this.#db = db;
    this.#clock = clock;
  }

  window(): { today: string; maxDate: string } {
    const today = this.#clock.today();
    return { today, maxDate: addDays(today, BOOKING_WINDOW_DAYS) };
  }

  create(user: User, deskId: number, date: string): BookingWithDesk {
    const { today, maxDate } = this.window();
    if (date < today || date > maxDate) throw errors.dateOutOfRange(); // BR-1
    if (isWeekend(date)) throw errors.dateWeekend(); // BR-2

    return this.#db
      .transaction(() => {
        const desk = this.#db
          .prepare('SELECT id FROM desks WHERE id = ? AND is_active = 1')
          .get(deskId);
        if (!desk) throw errors.notFound('Biurko');

        if (this.#hasActive('desk_id', deskId, date)) throw errors.deskTaken(); // BR-3
        if (this.#hasActive('user_id', user.id, date)) throw errors.userHasBooking(); // BR-4

        const { lastInsertRowid } = this.#db
          .prepare('INSERT INTO bookings (desk_id, user_id, date, created_at) VALUES (?, ?, ?, ?)')
          .run(deskId, user.id, date, new Date().toISOString());
        return this.#db
          .prepare(
            `SELECT ${BOOKING_COLUMNS} FROM bookings b JOIN desks d ON d.id = b.desk_id WHERE b.id = ?`,
          )
          .get(lastInsertRowid) as BookingWithDesk;
      })
      .immediate();
  }

  /** BR-5. Historia jest niezmienna także dla admina: „każda” rezerwacja znaczy „czyjakolwiek”. */
  cancel(user: User, bookingId: number): void {
    const booking = this.#db
      .prepare(
        `SELECT id, user_id AS userId, date FROM bookings WHERE id = ? AND status = 'active'`,
      )
      .get(bookingId) as Pick<Booking, 'id' | 'userId' | 'date'> | undefined;

    if (!booking) throw errors.notFound('Rezerwacja');
    if (booking.userId !== user.id && user.role !== 'admin') throw errors.forbidden();
    if (booking.date < this.#clock.today()) throw errors.bookingInPast();

    this.#db.prepare(`UPDATE bookings SET status = 'cancelled' WHERE id = ?`).run(bookingId);
  }

  listMine(userId: number): BookingWithDesk[] {
    return this.#db
      .prepare(
        `SELECT ${BOOKING_COLUMNS}
         FROM bookings b JOIN desks d ON d.id = b.desk_id
         WHERE b.user_id = ? AND b.status = 'active' AND b.date >= ?
         ORDER BY b.date`,
      )
      .all(userId, addDays(this.#clock.today(), -HISTORY_DAYS)) as BookingWithDesk[];
  }

  listForDate(date: string): AdminBooking[] {
    return this.#db
      .prepare(
        `SELECT ${BOOKING_COLUMNS}, u.name AS userName, u.email AS userEmail
         FROM bookings b
         JOIN desks d ON d.id = b.desk_id
         JOIN users u ON u.id = b.user_id
         WHERE b.date = ? AND b.status = 'active'
         ORDER BY d.code`,
      )
      .all(date) as AdminBooking[];
  }

  #hasActive(column: 'desk_id' | 'user_id', id: number, date: string): boolean {
    return (
      this.#db
        .prepare(`SELECT 1 FROM bookings WHERE ${column} = ? AND date = ? AND status = 'active'`)
        .get(id, date) !== undefined
    );
  }
}
