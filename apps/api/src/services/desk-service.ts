import type { Db } from '../db.js';
import type { Clock } from '../domain/clock.js';
import { errors } from '../domain/errors.js';
import type { Desk, DeskInput } from '../domain/types.js';

interface DeskRow {
  id: number;
  code: string;
  floor: number;
  has_monitor: number;
  near_window: number;
  is_active: number;
}

export interface DeskQuery {
  date: string;
  floor?: number | undefined;
  monitor?: boolean | undefined;
  window?: boolean | undefined;
  page: number;
  pageSize: number;
}

export interface DeskListItem extends Desk {
  isAvailable: boolean;
  isMine: boolean;
}

export interface AdminDesk extends Desk {
  futureBookings: number;
}

const toDesk = (row: DeskRow): Desk => ({
  id: row.id,
  code: row.code,
  floor: row.floor,
  hasMonitor: row.has_monitor === 1,
  nearWindow: row.near_window === 1,
  isActive: row.is_active === 1,
});

export class DeskService {
  readonly #db: Db;
  readonly #clock: Clock;

  constructor(db: Db, clock: Clock) {
    this.#db = db;
    this.#clock = clock;
  }

  /** BR-7: lista dla wszystkich ról zawiera tylko aktywne biurka. */
  list(userId: number, query: DeskQuery) {
    const { date, floor, monitor, window, page, pageSize } = query;
    const where = ['d.is_active = 1'];
    const params: number[] = [];
    if (floor !== undefined) {
      where.push('d.floor = ?');
      params.push(floor);
    }
    if (monitor) where.push('d.has_monitor = 1');
    if (window) where.push('d.near_window = 1');
    const filter = where.join(' AND ');

    const { total } = this.#db
      .prepare(`SELECT COUNT(*) AS total FROM desks d WHERE ${filter}`)
      .get(...params) as { total: number };

    const rows = this.#db
      .prepare(
        `SELECT d.*, b.user_id AS bookedBy
         FROM desks d
         LEFT JOIN bookings b ON b.desk_id = d.id AND b.date = ? AND b.status = 'active'
         WHERE ${filter}
         ORDER BY d.code
         LIMIT ? OFFSET ?`,
      )
      .all(date, ...params, pageSize, (page - 1) * pageSize) as (DeskRow & {
      bookedBy: number | null;
    })[];

    const items: DeskListItem[] = rows.map((row) => ({
      ...toDesk(row),
      isAvailable: row.bookedBy === null,
      isMine: row.bookedBy === userId,
    }));
    return { items, total, page, pageSize };
  }

  listForAdmin(): AdminDesk[] {
    const rows = this.#db
      .prepare(
        `SELECT d.*, COUNT(b.id) AS futureBookings
         FROM desks d
         LEFT JOIN bookings b ON b.desk_id = d.id AND b.status = 'active' AND b.date >= ?
         GROUP BY d.id
         ORDER BY d.code`,
      )
      .all(this.#clock.today()) as (DeskRow & { futureBookings: number })[];
    return rows.map((row) => ({ ...toDesk(row), futureBookings: row.futureBookings }));
  }

  create(input: DeskInput): Desk {
    if (this.#codeExists(input.code)) throw errors.deskCodeTaken();
    const { lastInsertRowid } = this.#db
      .prepare(
        'INSERT INTO desks (code, floor, has_monitor, near_window, is_active) VALUES (?, ?, ?, ?, ?)',
      )
      .run(input.code, input.floor, +input.hasMonitor, +input.nearWindow, +input.isActive);
    return this.#get(Number(lastInsertRowid));
  }

  /** BR-6: dezaktywacja i anulowanie rezerwacji to jedna transakcja. */
  update(id: number, patch: Partial<DeskInput>): Desk & { cancelledBookings: number } {
    return this.#db.transaction(() => {
      const current = this.#get(id);
      const next = { ...current, ...patch };
      if (next.code !== current.code && this.#codeExists(next.code)) throw errors.deskCodeTaken();

      this.#db
        .prepare(
          `UPDATE desks SET code = ?, floor = ?, has_monitor = ?, near_window = ?, is_active = ?
           WHERE id = ?`,
        )
        .run(next.code, next.floor, +next.hasMonitor, +next.nearWindow, +next.isActive, id);

      let cancelledBookings = 0;
      if (current.isActive && !next.isActive) {
        cancelledBookings = this.#db
          .prepare(
            `UPDATE bookings SET status = 'cancelled'
             WHERE desk_id = ? AND status = 'active' AND date >= ?`,
          )
          .run(id, this.#clock.today()).changes;
      }
      return { ...next, cancelledBookings };
    })();
  }

  #get(id: number): Desk {
    const row = this.#db.prepare('SELECT * FROM desks WHERE id = ?').get(id) as DeskRow | undefined;
    if (!row) throw errors.notFound('Biurko');
    return toDesk(row);
  }

  #codeExists(code: string): boolean {
    return this.#db.prepare('SELECT 1 FROM desks WHERE code = ?').get(code) !== undefined;
  }
}
