import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { setup, TODAY } from './helpers.js';

let ctx: ReturnType<typeof setup>;
beforeEach(() => {
  ctx = setup();
});

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('auth', () => {
  it('loguje i nie zwraca hasha hasła', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'anna@hotdesk.test', password: 'Test1234!' })
      .expect(200);
    expect(Object.keys(res.body.user).sort()).toEqual(['email', 'id', 'name', 'role']);
  });

  it.each([
    ['anna@hotdesk.test', 'zle'],
    ['nikt@hotdesk.test', 'Test1234!'],
    ['piotr@hotdesk.test', '!'],
  ])('odrzuca %s / %s tym samym błędem', async (email, password) => {
    const res = await request(ctx.app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it.each([{}, { Authorization: 'Bearer zepsuty' }, { Authorization: 'Basic abc' }])(
    'bez poprawnego tokenu (%j) zwraca 401',
    async (headers) => {
      await request(ctx.app).get('/api/desks').set(headers).expect(401);
    },
  );
});

describe('biurka', () => {
  it('filtruje, paginuje i oznacza moje rezerwacje', async () => {
    const token = await ctx.tokenFor('anna@hotdesk.test');
    ctx.bookings.create(ctx.anna, ctx.deskId('A-101'), TODAY);

    const res = await request(ctx.app)
      .get('/api/desks')
      .query({ date: TODAY, floor: 1, window: true, pageSize: 2 })
      .set(bearer(token))
      .expect(200);

    expect(res.body).toMatchObject({ total: 4, page: 1, pageSize: 2 });
    expect(res.body.items).toMatchObject([
      { code: 'A-101', isAvailable: false, isMine: true },
      { code: 'A-102', isAvailable: false, isMine: false },
    ]);
  });

  it.each([{ date: '2026-02-30' }, { floor: 9 }, { page: 0 }, { pageSize: 999 }, { monitor: 'x' }])(
    'odrzuca niepoprawne zapytanie %j',
    async (query) => {
      const token = await ctx.tokenFor('anna@hotdesk.test');
      const res = await request(ctx.app).get('/api/desks').query(query).set(bearer(token));
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    },
  );
});

describe('admin', () => {
  it('jest niedostępny dla pracownika', async () => {
    const token = await ctx.tokenFor('anna@hotdesk.test');
    const res = await request(ctx.app).get('/api/admin/desks').set(bearer(token));
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ code: 'FORBIDDEN', message: 'Brak uprawnień.' });
  });

  it('dodaje biurko, a duplikat odrzuca', async () => {
    const token = await ctx.tokenFor('admin@hotdesk.test');
    const add = () =>
      request(ctx.app)
        .post('/api/admin/desks')
        .set(bearer(token))
        .send({ code: 'D-101', floor: 1 });
    await add().expect(201);
    expect((await add().expect(409)).body.code).toBe('DESK_CODE_TAKEN');
  });

  it('nie pozwala zmienić kodu na zajęty', async () => {
    const token = await ctx.tokenFor('admin@hotdesk.test');
    await request(ctx.app)
      .patch(`/api/admin/desks/${ctx.deskId('A-101')}`)
      .set(bearer(token))
      .send({ code: 'A-102' })
      .expect(409);
  });
});

describe('błędy i tryby pracy', () => {
  it('niepoprawny JSON to 400, a nie 500', async () => {
    await request(ctx.app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{zepsute')
      .expect(400);
  });

  it('/test/* nie istnieje poza trybem testowym', async () => {
    await request(ctx.app).post('/test/reset').expect(404);
    await request(ctx.app).post('/test/seed').expect(404);
  });

  it('/test/reset w trybie testowym ustawia zegar i czyści dane', async () => {
    ctx = setup({ testEndpoints: true });
    ctx.bookings.create(ctx.anna, ctx.deskId('A-103'), TODAY);
    const res = await request(ctx.app).post('/test/reset').send({ now: '2026-05-04' }).expect(200);
    expect(res.body).toEqual({ today: '2026-05-04', maxDate: '2026-05-18' });
    expect(ctx.bookings.listMine(ctx.anna.id)).toEqual([]);
  });

  it('/test/seed odrzuca nieznane biurko zamiast cicho je pominąć', async () => {
    ctx = setup({ testEndpoints: true });
    const res = await request(ctx.app)
      .post('/test/seed')
      .send({ bookings: [{ deskCode: 'X-999', userEmail: 'anna@hotdesk.test', date: TODAY }] });
    expect(res.status).toBe(500);
  });

  it('konfiguracja: produkcja wymaga sekretu i nie włącza /test/*', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
    expect(loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'x' }).testEndpoints).toBe(false);
    expect(loadConfig({ NODE_ENV: 'test' }).testEndpoints).toBe(true);
  });
});
