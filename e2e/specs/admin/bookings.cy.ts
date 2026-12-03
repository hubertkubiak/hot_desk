import { DATES, USERS } from '../../support/data';

describe('Admin: rezerwacje', () => {
  beforeEach(() => {
    cy.resetDb();
  });

  it('pokazuje rezerwacje wybranego dnia', () => {
    cy.login('admin');
    cy.visit('/admin/bookings');
    cy.getByCy('admin-booking-row').should('have.length', 3);
    cy.getItem('admin-booking-row', 'A-102').should('contain.text', 'Piotr Zieliński');

    cy.pickDate(DATES.tomorrow);
    cy.getByCy('admin-booking-row').should('have.length', 2);
    cy.pickDate('2026-03-12');
    cy.getByCy('admin-bookings-empty').should('be.visible');
  });

  it('anuluje cudzą rezerwację, a pracownik przestaje ją widzieć', () => {
    cy.bookDeskViaApi('A-101', DATES.today, 'employee');
    cy.login('admin');
    cy.visit('/admin/bookings');
    cy.getItem('admin-booking-row', 'Anna Nowak').getByCy('admin-booking-cancel').click();
    cy.getByCy('confirm-message').should('contain.text', 'A-101, Anna Nowak');
    cy.confirmDialog();

    cy.getByCy('toast-success').should('contain.text', 'Rezerwacja anulowana');
    cy.getItem('admin-booking-row', 'Anna Nowak').should('not.exist');
    cy.getByCy('admin-booking-row').should('have.length', 3);

    cy.login('employee');
    cy.visit('/bookings');
    cy.getByCy('bookings-empty').should('be.visible');
  });

  it('minionych rezerwacji nie da się anulować', () => {
    cy.resetDb({ now: '2026-03-04' });
    cy.seed({ bookings: [{ deskCode: 'A-101', userEmail: USERS.anna, date: DATES.tomorrow }] });
    cy.login('admin');
    cy.visit('/admin/bookings');
    cy.getByCy('admin-booking-cancel').should('exist');

    cy.pickDate(DATES.tomorrow); // Wtorek 3 marca, czyli już wczoraj.
    cy.getByCy('admin-booking-row').should('have.length', 1).and('contain.text', 'Anna Nowak');
    cy.getByCy('admin-booking-cancel').should('not.exist');
  });
});
