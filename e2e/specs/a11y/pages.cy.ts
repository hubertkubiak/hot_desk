import { DATES, USERS } from '../../support/data';

/** Każdy wpis czeka na gotowy widok, żeby axe nie badał szkieletu. */
const pages = [
  { name: 'logowanie', path: '/login', role: null, ready: 'login-form' },
  { name: 'biurka', path: '/desks', role: 'employee', ready: 'desks-grid' },
  { name: 'moje rezerwacje', path: '/bookings', role: 'employee', ready: 'bookings-upcoming' },
  { name: 'admin: biurka', path: '/admin/desks', role: 'admin', ready: 'admin-desks-table' },
  {
    name: 'admin: rezerwacje',
    path: '/admin/bookings',
    role: 'admin',
    ready: 'admin-bookings-table',
  },
] as const;

describe('Dostępność', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.seed({
      bookings: [
        { deskCode: 'A-101', userEmail: USERS.anna, date: DATES.today },
        { deskCode: 'A-101', userEmail: USERS.anna, date: DATES.lastFriday },
      ],
    });
  });

  pages.forEach(({ name, path, role, ready }) => {
    it(`axe: ${name}`, () => {
      if (role) cy.login(role);
      cy.visit(path);
      cy.getByCy(ready).should('be.visible');
      cy.assertAccessible();
    });
  });

  it('axe: błędy formularza i otwarty dialog', () => {
    cy.login('admin');
    cy.visit('/admin/desks');
    cy.getByCy('desk-add').click();
    cy.getByCy('desk-form-code').type('źle');
    cy.getByCy('desk-form-code').blur();
    cy.getByCy('desk-form-code-error').should('be.visible');
    cy.assertAccessible();
  });

  it('logowanie samą klawiaturą', () => {
    cy.visit('/login');
    cy.getByCy('login-email').focus();
    cy.getByCy('login-email').type('anna@hotdesk.test');
    // cy.press wysyła prawdziwy Tab przeglądarki, więc sprawdza faktyczną kolejność fokusu.
    // Enter idzie przez type(), bo ten z cy.press nie uruchamia domyślnej akcji przycisku.
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.getByCy('login-password').should('have.focus').type('Test1234!');
    cy.getByCy('login-submit').should('be.enabled');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.getByCy('login-submit').should('have.focus').type('{enter}');
    cy.location('pathname').should('eq', '/desks');
  });

  it('dialog przejmuje fokus, a Escape oddaje go przyciskowi', () => {
    cy.login('employee');
    cy.visit(`/desks?date=${DATES.tomorrow}`);
    // Bez focus() komenda type() najpierw kliknęłaby przycisk.
    cy.getItem('desk-card', 'A-102').getByCy('desk-book').focus();
    cy.getItem('desk-card', 'A-102').getByCy('desk-book').type('{enter}');
    cy.getByCy('confirm-cancel').should('have.focus');
    cy.focused().type('{esc}');
    cy.getByCy('confirm-dialog').should('not.exist');
    cy.getItem('desk-card', 'A-102').getByCy('desk-book').should('have.focus');
  });
});
