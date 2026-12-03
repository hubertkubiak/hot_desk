import { DATES, USERS } from '../../support/data';

const row = (code: string) => cy.getItem('admin-desk-row', code);

describe('Admin: biurka', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.login('admin');
  });

  it('pokazuje wszystkie biurka, także nieaktywne', () => {
    cy.visit('/admin/desks');
    cy.getByCy('admin-desk-row').should('have.length', 24);
    row('C-308').getControl('admin-desk-active').should('have.attr', 'aria-checked', 'false');
    row('A-102').within(() => {
      cy.getByCy('admin-desk-features').should('have.text', 'przy oknie');
      cy.getByCy('admin-desk-bookings').should('have.text', '1');
      cy.getControl('admin-desk-active').should('have.attr', 'aria-checked', 'true');
    });
  });

  it('dodaje biurko, które od razu widzi pracownik', () => {
    cy.intercept('POST', '/api/admin/desks').as('create');
    cy.visit('/admin/desks');
    cy.getByCy('desk-add').click();
    cy.getByCy('desk-form-code').type('A-109');
    cy.getByCy('desk-form-floor').click();
    cy.getByCy('desk-form-floor-2').click();
    cy.getControl('desk-form-monitor').check();
    cy.getByCy('desk-form-submit').click();

    cy.wait('@create').its('request.body').should('deep.eq', {
      code: 'A-109',
      floor: 2,
      hasMonitor: true,
      nearWindow: false,
    });
    cy.getByCy('toast-success').should('contain.text', 'A-109');
    cy.getByCy('desk-form').should('not.exist');
    row('A-109').should('exist');

    cy.login('employee');
    cy.visit('/desks?floor=2');
    cy.getItem('desk-card', 'A-109').getByCy('desk-status').should('have.text', 'Wolne');
  });

  it('kod w złym formacie blokuje formularz', () => {
    cy.visit('/admin/desks');
    cy.getByCy('desk-add').click();
    ['a-101', 'A101', 'A-1011'].forEach((code) => {
      cy.getByCy('desk-form-code').clear();
      cy.getByCy('desk-form-code').type(code);
      cy.getByCy('desk-form-code').blur();
      cy.getByCy('desk-form-code-error').should('have.text', 'Kod musi mieć format A-101');
      cy.getByCy('desk-form-submit').should('be.disabled');
    });
  });

  it('duplikat kodu to błąd przy polu, który znika po poprawce', () => {
    cy.visit('/admin/desks');
    cy.getByCy('desk-add').click();
    cy.getByCy('desk-form-code').type('A-101');
    cy.getByCy('desk-form-submit').click();

    cy.getByCy('desk-form-code-error').should('have.text', 'Biurko o tym kodzie już istnieje');
    cy.getByCy('desk-form').should('be.visible');

    cy.getByCy('desk-form-code').type('{backspace}9');
    cy.getByCy('desk-form-code-error').should('not.exist');
    cy.getByCy('desk-form-submit').click();
    row('A-109').should('exist');
  });

  describe('dezaktywacja (BR-6)', () => {
    beforeEach(() => {
      cy.seed({
        bookings: [
          { deskCode: 'A-103', userEmail: USERS.anna, date: DATES.lastFriday },
          { deskCode: 'A-103', userEmail: USERS.anna, date: DATES.tomorrow },
          { deskCode: 'A-103', userEmail: USERS.kasia, date: '2026-03-04' },
        ],
      });
      cy.intercept('PATCH', '/api/admin/desks/*').as('update');
      cy.visit('/admin/desks');
    });

    it('ostrzega o liczbie rezerwacji i anuluje je pracownikom', () => {
      row('A-103').getControl('admin-desk-active').click();
      cy.getByCy('confirm-message').should(
        'have.text',
        'Dezaktywacja anuluje 2 rezerwacje. Kontynuować?',
      );
      cy.confirmDialog();

      cy.wait('@update').its('response.body.cancelledBookings').should('eq', 2);
      row('A-103').getControl('admin-desk-active').should('have.attr', 'aria-checked', 'false');
      row('A-103').getByCy('admin-desk-bookings').should('have.text', '0');

      // Ten sam fakt oczami pracownika: przyszłość znika, historia zostaje.
      cy.login('employee');
      cy.visit('/bookings');
      cy.getByCy('bookings-past').getItem('booking-item', 'A-103').should('be.visible');
      cy.getByCy('bookings-upcoming-empty').should('be.visible');
      cy.visit('/desks');
      cy.getByCy('desk-card').should('have.length', 8);
      cy.getItem('desk-card', 'A-103').should('not.exist');
    });

    it('rezygnacja przywraca przełącznik i niczego nie wysyła', () => {
      row('A-103').getControl('admin-desk-active').click();
      cy.getByCy('confirm-cancel').click();
      cy.getByCy('confirm-dialog').should('not.exist');
      row('A-103').getControl('admin-desk-active').should('have.attr', 'aria-checked', 'true');
      cy.get('@update.all').should('have.length', 0);
    });

    it('biurko bez rezerwacji wyłącza się bez pytania', () => {
      row('A-104').getControl('admin-desk-active').click();
      cy.wait('@update').its('response.statusCode').should('eq', 200);
      cy.getByCy('confirm-dialog').should('not.exist');
      row('A-104').getControl('admin-desk-active').should('have.attr', 'aria-checked', 'false');
    });

    it('błąd serwera cofa przełącznik', () => {
      cy.intercept('PATCH', '/api/admin/desks/*', {
        statusCode: 500,
        fixture: 'error-server.json',
      });
      row('A-104').getControl('admin-desk-active').click();
      cy.getByCy('toast-error').should('contain.text', 'Wystąpił błąd serwera');
      row('A-104').getControl('admin-desk-active').should('have.attr', 'aria-checked', 'true');
    });
  });
});
