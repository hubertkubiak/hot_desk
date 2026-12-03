import { DATES, USERS } from '../../support/data';

describe('Moje rezerwacje', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.login('employee');
  });

  it('anulowana rezerwacja znika i zwalnia biurko', { tags: '@smoke' }, () => {
    cy.intercept('DELETE', '/api/bookings/*').as('cancel');
    // Krok przygotowawczy przez UI, bo na produkcji nie znamy z góry wolnego biurka.
    cy.visit('/desks');
    cy.getByCy('desk-card').should('have.length', 8);
    cy.getByCy('desk-book').first().click();
    cy.confirmDialog();
    cy.getByCy('toast-success').should('be.visible');

    cy.getByCy('nav-bookings').click();
    cy.getByCy('booking-cancel').should('have.length', 1).click();
    cy.confirmDialog();

    cy.wait('@cancel').its('response.statusCode').should('eq', 204);
    cy.getByCy('toast-success').should('contain.text', 'Rezerwacja anulowana');
    cy.getByCy('booking-cancel').should('not.exist');
  });

  it('dzieli rezerwacje na nadchodzące i minione', () => {
    // Przeszłości API nie przyjmie, dlatego wstrzykuje ją /test/seed.
    cy.seed({
      bookings: [
        { deskCode: 'A-101', userEmail: USERS.anna, date: '2026-02-26' },
        { deskCode: 'A-103', userEmail: USERS.anna, date: DATES.lastFriday },
        { deskCode: 'A-104', userEmail: USERS.anna, date: DATES.today },
        { deskCode: 'B-201', userEmail: USERS.anna, date: DATES.tomorrow },
        { deskCode: 'B-202', userEmail: USERS.anna, date: '2026-03-05', status: 'cancelled' },
      ],
    });
    cy.visit('/bookings');

    const codesIn = (section: string, codes: string[]) =>
      cy
        .getByCy(section)
        .getByCy('booking-desk')
        .should(($desks) => {
          expect([...$desks].map((desk) => desk.innerText)).to.deep.eq(codes);
        });
    // Dzisiejsza nadal jest „nadchodząca”, a minione idą od najnowszej.
    codesIn('bookings-upcoming', ['A-104', 'B-201']);
    codesIn('bookings-past', ['A-103', 'A-101']);

    cy.getByCy('bookings-upcoming').getByCy('booking-cancel').should('have.length', 2);
    cy.getByCy('bookings-past').getByCy('booking-cancel').should('not.exist');
  });

  it('dialog anulowania można zamknąć bez skutków', () => {
    cy.seed({ bookings: [{ deskCode: 'A-101', userEmail: USERS.anna, date: DATES.today }] });
    cy.visit('/bookings');
    cy.getByCy('booking-cancel').click();
    cy.getByCy('confirm-message').should('contain.text', 'A-101, poniedziałek, 2 marca');
    cy.getByCy('confirm-cancel').click();
    cy.getByCy('confirm-dialog').should('not.exist');
    cy.getByCy('booking-item').should('have.length', 1);
  });

  it('rezerwacja anulowana w drugiej karcie nie zostawia martwego wiersza', () => {
    cy.seed({ bookings: [{ deskCode: 'A-101', userEmail: USERS.anna, date: DATES.today }] });
    cy.visit('/bookings');
    cy.getByCy('booking-item').should('have.length', 1);

    cy.cancelOwnBookings();
    cy.getByCy('booking-cancel').click();
    cy.confirmDialog();

    cy.getByCy('toast-error').should('contain.text', 'Rezerwacja nie istnieje');
    cy.getByCy('bookings-empty').should('be.visible');
  });

  it('pusty stan prowadzi do biurek', () => {
    cy.visit('/bookings');
    cy.getByCy('bookings-empty').should('contain.text', 'Nie masz jeszcze żadnych rezerwacji');
    cy.getByCy('bookings-empty-link').click();
    cy.location('pathname').should('eq', '/desks');
  });

  it('po błędzie 500 da się spróbować ponownie', () => {
    cy.intercept(
      { pathname: '/api/bookings/mine', times: 1 },
      { statusCode: 500, fixture: 'error-server.json' },
    );
    cy.visit('/bookings');
    cy.getByCy('bookings-error').should('be.visible');
    cy.getByCy('bookings-retry').click();
    cy.getByCy('bookings-empty').should('be.visible');
  });
});
