import request from 'supertest';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';
import { Clock } from '../src/domain/clock.js';
import type { User } from '../src/domain/types.js';
import { DEMO_PASSWORD, resetDb } from '../src/seed.js';
import { BookingService } from '../src/services/booking-service.js';
import { DeskService } from '../src/services/desk-service.js';

/** Poniedziałek. Ostatni dzień okna rezerwacji (2026-03-16) to też poniedziałek. */
export const TODAY = '2026-03-02';

export function setup({ testEndpoints = false } = {}) {
  const db = openDb();
  const clock = new Clock();
  clock.freeze(TODAY);
  resetDb(db, TODAY);

  const user = (email: string) =>
    db.prepare('SELECT id, email, name, role FROM users WHERE email = ?').get(email) as User;
  const deskId = (code: string) =>
    (db.prepare('SELECT id FROM desks WHERE code = ?').get(code) as { id: number }).id;

  const app = createApp({
    db,
    clock,
    config: { jwtSecret: 'test', testEndpoints, commit: 'abc123', smokeUser: null },
  });
  const tokenFor = async (email: string) => {
    const res = await request(app).post('/api/auth/login').send({ email, password: DEMO_PASSWORD });
    return res.body.token as string;
  };

  return {
    db,
    clock,
    app,
    deskId,
    tokenFor,
    bookings: new BookingService(db, clock),
    desks: new DeskService(db, clock),
    anna: user('anna@hotdesk.test'),
    admin: user('admin@hotdesk.test'),
    piotr: user('piotr@hotdesk.test'),
  };
}
