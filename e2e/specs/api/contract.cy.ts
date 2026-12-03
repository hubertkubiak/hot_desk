import type { z } from 'zod';
import { contracts } from '../../support/contracts';
import { DATES, USERS, type Role } from '../../support/data';

const assertMatches = (schema: z.ZodType, value: unknown) => {
  const result = schema.safeParse(value);
  expect(result.error?.issues ?? [], 'niezgodności z kontraktem').to.deep.eq([]);
};

/**
 * Stuby w specach są tyle warte, ile ich zgodność z backendem. Ten spec sprawdza jednym
 * schematem obie strony: żywe odpowiedzi API i pliki z fixtures/.
 */
describe('Kontrakt API', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.seed({ bookings: [{ deskCode: 'A-101', userEmail: USERS.anna, date: DATES.today }] });
  });

  const endpoints: { url: string; role: Role; schema: z.ZodType }[] = [
    { url: '/api/meta', role: 'employee', schema: contracts.meta },
    { url: '/api/auth/me', role: 'employee', schema: contracts.user },
    { url: '/api/desks', role: 'employee', schema: contracts.desksPage },
    { url: '/api/bookings/mine', role: 'employee', schema: contracts.bookings.nonempty() },
    { url: '/api/admin/desks', role: 'admin', schema: contracts.adminDesks.nonempty() },
    {
      url: `/api/admin/bookings?date=${DATES.today}`,
      role: 'admin',
      schema: contracts.adminBookings.nonempty(),
    },
  ];
  endpoints.forEach(({ url, role, schema }) => {
    it(`GET ${url}`, () => {
      cy.apiAs(role, { url }).then(({ status, body }) => {
        expect(status).to.eq(200);
        assertMatches(schema, body);
      });
    });
  });

  it('POST /api/auth/login', () => {
    cy.loginViaApi('employee').then((body) => assertMatches(contracts.session, body));
  });

  it('błędy 400, 401, 403, 404 i 409 mają wspólny format', () => {
    cy.request({ url: '/api/desks', failOnStatusCode: false }).then(({ status, body }) => {
      expect(status).to.eq(401);
      assertMatches(contracts.error, body);
    });
    const book = (deskId: number) => ({
      method: 'POST',
      url: '/api/bookings',
      body: { deskId, date: DATES.today },
    });
    [
      { expected: 400, request: { url: '/api/desks?floor=9' } },
      { expected: 403, request: { url: '/api/admin/desks' } },
      { expected: 404, request: book(9999) },
      { expected: 409, request: book(1) },
    ].forEach(({ expected, request }) => {
      cy.apiAs('employee', request).then(({ status, body }) => {
        expect(status).to.eq(expected);
        assertMatches(contracts.error, body);
      });
    });
  });

  [
    { file: 'desks-empty.json', schema: contracts.desksPage },
    { file: 'error-server.json', schema: contracts.error },
    { file: 'error-unauthorized.json', schema: contracts.error },
  ].forEach(({ file, schema }) => {
    it(`fixture ${file} zgadza się z kontraktem`, () => {
      cy.fixture(file).then((body) => assertMatches(schema, body));
    });
  });
});
