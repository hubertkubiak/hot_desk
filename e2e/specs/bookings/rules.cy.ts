import type { Booking } from '../../support/contracts';
import { DATES, USERS } from '../../support/data';

/** UI nie pozwala złamać reguł, więc sprawdzamy, czy API broni się samo. */
describe('Reguły rezerwacji bez pośrednictwa UI', () => {
  beforeEach(() => {
    cy.resetDb();
  });

  const book = (date: string) =>
    cy.apiAs('employee', { method: 'POST', url: '/api/bookings', body: { deskId: 1, date } });

  [
    { name: 'BR-1: wczoraj', date: '2026-03-01', code: 'DATE_OUT_OF_RANGE' },
    { name: 'BR-1: dziś + 15 dni', date: DATES.firstTooLate, code: 'DATE_OUT_OF_RANGE' },
    { name: 'BR-2: sobota', date: DATES.saturday, code: 'DATE_WEEKEND' },
    { name: 'data, która nie istnieje', date: '2026-02-30', code: 'VALIDATION_ERROR' },
  ].forEach(({ name, date, code }) => {
    it(`${name} → 400 ${code}`, () => {
      book(date).then(({ status, body }) => {
        expect(status).to.eq(400);
        expect(body).to.have.property('code', code);
      });
    });
  });

  it('BR-5: pracownik nie anuluje cudzej ani minionej rezerwacji', () => {
    cy.seed({
      bookings: [{ deskCode: 'A-101', userEmail: USERS.anna, date: DATES.lastFriday }],
    });
    const cancel = (id: number | undefined) =>
      cy.apiAs('employee', { method: 'DELETE', url: `/api/bookings/${id}` });

    cy.apiAs('admin', { url: '/api/admin/bookings', qs: { date: DATES.today } }).then(
      ({ body }) => {
        cancel((body as Booking[])[0]?.id)
          .its('status')
          .should('eq', 403);
      },
    );
    cy.apiAs('employee', { url: '/api/bookings/mine' }).then(({ body }) => {
      cancel((body as Booking[])[0]?.id)
        .its('body.code')
        .should('eq', 'BOOKING_IN_PAST');
    });
  });
});
