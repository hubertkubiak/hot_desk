import express, { Router, type Express } from 'express';
import type { Config } from './config.js';
import type { Db } from './db.js';
import type { Clock } from './domain/clock.js';
import * as middleware from './http/middleware.js';
import * as schemas from './http/schemas.js';
import { insertBookings, insertDesks, resetDb } from './seed.js';
import { AuthService } from './services/auth-service.js';
import { BookingService } from './services/booking-service.js';
import { DeskService } from './services/desk-service.js';

const { currentUser, parse, requireAuth, requireRole } = middleware;

export interface AppDeps {
  db: Db;
  clock: Clock;
  config: Pick<Config, 'jwtSecret' | 'testEndpoints' | 'commit' | 'smokeUser'>;
}

export function createApp({ db, clock, config }: AppDeps): Express {
  const auth = new AuthService(db, config.jwtSecret);
  const bookings = new BookingService(db, clock);
  const desks = new DeskService(db, clock);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  const api = Router();
  api.get('/health', (_req, res) => {
    res.json({ status: 'ok', commit: config.commit });
  });
  api.get('/meta', (_req, res) => {
    res.json(bookings.window());
  });
  api.post('/auth/login', async (req, res) => {
    const { email, password } = parse(schemas.loginBody, req.body);
    res.json(await auth.login(email, password));
  });

  // Wszystko poniżej wymaga tokenu.
  api.use(requireAuth(auth));

  api.get('/auth/me', (_req, res) => {
    res.json(currentUser(res));
  });
  api.get('/desks', (req, res) => {
    const query = parse(schemas.desksQuery, req.query);
    res.json(desks.list(currentUser(res).id, { ...query, date: query.date ?? clock.today() }));
  });
  api.post('/bookings', (req, res) => {
    const { deskId, date } = parse(schemas.bookingBody, req.body);
    res.status(201).json(bookings.create(currentUser(res), deskId, date));
  });
  api.get('/bookings/mine', (_req, res) => {
    res.json(bookings.listMine(currentUser(res).id));
  });
  api.delete('/bookings/:id', (req, res) => {
    bookings.cancel(currentUser(res), parse(schemas.idParam, req.params).id);
    res.status(204).end();
  });

  const admin = Router();
  admin.use(requireRole('admin'));
  admin.get('/desks', (_req, res) => {
    res.json(desks.listForAdmin());
  });
  admin.post('/desks', (req, res) => {
    res.status(201).json(desks.create(parse(schemas.createDeskBody, req.body)));
  });
  admin.patch('/desks/:id', (req, res) => {
    const { id } = parse(schemas.idParam, req.params);
    res.json(desks.update(id, parse(schemas.updateDeskBody, req.body)));
  });
  admin.get('/bookings', (req, res) => {
    res.json(bookings.listForDate(parse(schemas.adminBookingsQuery, req.query).date));
  });
  api.use('/admin', admin);

  app.use('/api', api);

  if (config.testEndpoints) {
    app.post('/test/reset', (req, res) => {
      const { now } = parse(schemas.testResetBody, req.body);
      clock.freeze(now ?? null);
      resetDb(db, clock.today(), config.smokeUser);
      res.json(bookings.window());
    });
    app.post('/test/seed', (req, res) => {
      const seed = parse(schemas.testSeedBody, req.body);
      db.transaction(() => {
        insertDesks(db, seed.desks);
        insertBookings(db, seed.bookings);
      })();
      res.status(201).json({ desks: seed.desks.length, bookings: seed.bookings.length });
    });
  }

  app.use(middleware.notFoundHandler);
  app.use(middleware.errorHandler);
  return app;
}
