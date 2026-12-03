import bcrypt from 'bcryptjs';
import type { Config } from './config.js';
import type { Db } from './db.js';
import { addWorkdays } from './domain/dates.js';
import type { BookingStatus, DeskInput } from './domain/types.js';

/** Jawne dane testowe, opisane w README. */
export const DEMO_PASSWORD = 'Test1234!';

/** Wartość, której bcrypt nigdy nie dopasuje: współpracownicy nie mogą się zalogować. */
const NO_LOGIN = '!';

const COLLEAGUES = [
  { email: 'piotr@hotdesk.test', name: 'Piotr Zieliński' },
  { email: 'kasia@hotdesk.test', name: 'Katarzyna Wójcik' },
  { email: 'marek@hotdesk.test', name: 'Marek Lewandowski' },
];

/** `inWorkdays` liczone od pierwszego dnia roboczego, więc seed pasuje do każdego „dziś”. */
const COLLEAGUE_BOOKINGS = [
  { deskCode: 'A-102', userEmail: 'piotr@hotdesk.test', inWorkdays: 0 },
  { deskCode: 'A-105', userEmail: 'kasia@hotdesk.test', inWorkdays: 0 },
  { deskCode: 'B-203', userEmail: 'marek@hotdesk.test', inWorkdays: 0 },
  { deskCode: 'A-101', userEmail: 'piotr@hotdesk.test', inWorkdays: 1 },
  { deskCode: 'C-302', userEmail: 'kasia@hotdesk.test', inWorkdays: 1 },
  { deskCode: 'B-201', userEmail: 'marek@hotdesk.test', inWorkdays: 2 },
];

/** 24 biurka: 3 piętra po 8. Nieparzyste mają monitor, 1-4 stoją przy oknie, C-308 jest nieaktywne. */
export const SEED_DESKS: DeskInput[] = ['A', 'B', 'C'].flatMap((letter, index) =>
  Array.from({ length: 8 }, (_, i) => {
    const floor = index + 1;
    const code = `${letter}-${floor}0${i + 1}`;
    return {
      code,
      floor,
      hasMonitor: i % 2 === 0,
      nearWindow: i < 4,
      isActive: code !== 'C-308',
    };
  }),
);

const hashes = new Map<string, string>();
/** Reset bazy leci przed każdym testem E2E, dlatego kosztowny hash liczymy raz na proces. */
function hash(password: string): string {
  let result = hashes.get(password);
  if (!result) {
    result = bcrypt.hashSync(password, 10);
    hashes.set(password, result);
  }
  return result;
}

export interface SeedBooking {
  deskCode: string;
  userEmail: string;
  date: string;
  status?: BookingStatus | undefined;
}

export function insertDesks(db: Db, desks: DeskInput[]): void {
  const insert = db.prepare(
    'INSERT INTO desks (code, floor, has_monitor, near_window, is_active) VALUES (?, ?, ?, ?, ?)',
  );
  for (const d of desks) {
    insert.run(d.code, d.floor, +d.hasMonitor, +d.nearWindow, +d.isActive);
  }
}

export function insertBookings(db: Db, bookings: SeedBooking[]): void {
  // Podzapytania dają NULL dla nieznanego kodu/e-maila, co łamie NOT NULL i głośno psuje test.
  const insert = db.prepare(`
    INSERT INTO bookings (desk_id, user_id, date, status, created_at)
    VALUES (
      (SELECT id FROM desks WHERE code = ?),
      (SELECT id FROM users WHERE email = ?),
      ?, ?, ?
    )`);
  for (const b of bookings) {
    insert.run(b.deskCode, b.userEmail, b.date, b.status ?? 'active', new Date().toISOString());
  }
}

export function resetDb(db: Db, today: string, smokeUser: Config['smokeUser'] = null): void {
  db.transaction(() => {
    db.exec('DELETE FROM bookings; DELETE FROM desks; DELETE FROM users;');

    const insertUser = db.prepare(
      'INSERT INTO users (email, name, role, password_hash) VALUES (?, ?, ?, ?)',
    );
    insertUser.run('anna@hotdesk.test', 'Anna Nowak', 'employee', hash(DEMO_PASSWORD));
    insertUser.run('admin@hotdesk.test', 'Adam Admin', 'admin', hash(DEMO_PASSWORD));
    for (const c of COLLEAGUES) insertUser.run(c.email, c.name, 'employee', NO_LOGIN);
    if (smokeUser) {
      insertUser.run(smokeUser.email, 'Konto Smoke', 'employee', hash(smokeUser.password));
    }

    insertDesks(db, SEED_DESKS);
    insertBookings(
      db,
      COLLEAGUE_BOOKINGS.map(({ inWorkdays, ...b }) => ({
        ...b,
        date: addWorkdays(today, inWorkdays),
      })),
    );
  })();
}

export function seedIfEmpty(db: Db, today: string, smokeUser: Config['smokeUser'] = null): void {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (count === 0) resetDb(db, today, smokeUser);
}
