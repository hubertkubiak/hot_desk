import { DATES, USERS } from '../../support/data';

const book = (code: string) => {
  cy.getItem('desk-card', code).getByCy('desk-book').click();
  cy.confirmDialog();
};

describe('Rezerwacja biurka', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.login('employee');
    cy.intercept('POST', '/api/bookings').as('book');
  });

  it('wolne biurko trafia do moich rezerwacji', { tags: '@smoke' }, () => {
    cy.visit('/desks');
    // Bez stałego kodu biurka, bo ten sam test działa na żywych danych produkcji.
    cy.getByCy('desk-card').should('have.length', 8);
    cy.getByCy('desk-book').first().click();
    cy.confirmDialog();

    cy.wait('@book').then(({ response }) => {
      expect(response?.statusCode).to.eq(201);
      const code: string = response?.body.deskCode;

      cy.getByCy('toast-success').should('contain.text', code);
      cy.getItem('desk-card', code).getByCy('desk-status').should('have.text', 'Twoje');

      cy.getByCy('nav-bookings').click();
      cy.getByCy('bookings-upcoming').getItem('booking-item', code).should('be.visible');
    });
  });

  it('wysyła wybrane biurko i datę, dokładnie raz', () => {
    cy.visit(`/desks?date=${DATES.lastBookable}`);
    cy.getItem('desk-card', 'A-104').getByCy('desk-book').click();
    cy.getByCy('confirm-dialog')
      .should('contain.text', 'A-104')
      .and('contain.text', 'poniedziałek, 16 marca');
    cy.confirmDialog();

    cy.wait('@book').its('request.body').should('have.property', 'date', DATES.lastBookable);
    cy.getItem('desk-card', 'A-104').getByCy('desk-status').should('have.text', 'Twoje');
    cy.get('@book.all').should('have.length', 1);
  });

  it('rezygnacja w dialogu niczego nie rezerwuje', () => {
    cy.visit('/desks');
    cy.getItem('desk-card', 'A-101').getByCy('desk-book').click();
    cy.getByCy('confirm-cancel').click();

    cy.getByCy('confirm-dialog').should('not.exist');
    cy.getItem('desk-card', 'A-101').getByCy('desk-status').should('have.text', 'Wolne');
    cy.get('@book.all').should('have.length', 0);
  });

  it('DESK_TAKEN: ktoś był szybszy, więc lista się odświeża', () => {
    cy.visit('/desks');
    cy.getItem('desk-card', 'A-101').getByCy('desk-status').should('have.text', 'Wolne');

    // Prawdziwy wyścig: Anna ma już listę na ekranie, a admin zajmuje biurko przez API.
    cy.bookDeskViaApi('A-101', DATES.today);
    book('A-101');

    cy.wait('@book')
      .its('response')
      .should('deep.include', {
        statusCode: 409,
        body: { code: 'DESK_TAKEN', message: 'Biurko jest już zarezerwowane na ten dzień.' },
      });
    cy.getByCy('toast-error').should('contain.text', 'Biurko jest już zarezerwowane');
    cy.getItem('desk-card', 'A-101').getByCy('desk-status').should('have.text', 'Zajęte');
  });

  it('USER_HAS_BOOKING: drugie biurko tego dnia odsyła do moich rezerwacji', () => {
    cy.seed({ bookings: [{ deskCode: 'C-301', userEmail: USERS.anna, date: DATES.today }] });
    cy.visit('/desks');
    book('A-101');

    cy.wait('@book').its('response.body.code').should('eq', 'USER_HAS_BOOKING');
    cy.getByCy('toast-error').should('contain.text', 'Masz już rezerwację na ten dzień');
    cy.getByCy('toast-link').click();
    cy.location('pathname').should('eq', '/bookings');
    cy.getByCy('bookings-upcoming').getItem('booking-item', 'C-301').should('be.visible');
  });

  it('nieoczekiwany błąd serwera nie udaje sukcesu', () => {
    cy.intercept('POST', '/api/bookings', { statusCode: 502, body: '<html>Bad gateway</html>' });
    cy.visit('/desks');
    book('A-101');

    cy.getByCy('toast-error').should('contain.text', 'Coś poszło nie tak');
    cy.getItem('desk-card', 'A-101').getByCy('desk-status').should('have.text', 'Wolne');
    cy.getItem('desk-card', 'A-101').getByCy('desk-book').should('be.enabled');
  });

  it('działa na telefonie', { viewportWidth: 375, viewportHeight: 667 }, () => {
    cy.visit('/desks');
    book('A-101');
    cy.getItem('desk-card', 'A-101').getByCy('desk-status').should('have.text', 'Twoje');
    cy.document()
      .its('documentElement')
      .should(({ scrollWidth, clientWidth }) => {
        expect(scrollWidth, 'brak poziomego przewijania').to.be.at.most(clientWidth);
      });
  });
});
