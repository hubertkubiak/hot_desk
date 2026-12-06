import { DATES, USERS } from '../support/data';

/**
 * Trzy ekrany, na których układ jest najgęstszy. Dane i „dziś” są stałe, więc obraz też.
 * Po zamierzonej zmianie wyglądu: `npm run e2e:visual:update` i commit nowych wzorców.
 */
describe('Regresja wizualna', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.seed({
      bookings: [
        // Seed bazowy zajmuje już kilka biurek na dziś, więc widać też cudze rezerwacje.
        { deskCode: 'A-104', userEmail: USERS.anna, date: DATES.today },
        { deskCode: 'C-303', userEmail: USERS.anna, date: DATES.tomorrow },
      ],
    });
  });

  /** Zrzut dopiero z docelowym fontem i bez fokusu: mrugający kursor zmieniałby obraz. */
  const snapshot = (name: string) => {
    cy.document().its('fonts.status').should('eq', 'loaded');
    cy.document().then((doc) => (doc.activeElement as HTMLElement | null)?.blur());
    cy.compareSnapshot(name);
  };

  it('logowanie', () => {
    cy.visit('/login');
    cy.getByCy('login-form').should('be.visible');
    snapshot('logowanie');
  });

  it('lista biurek: wolne, zajęte i własne', () => {
    cy.login('employee');
    cy.visit(`/desks?date=${DATES.today}`);
    cy.getByCy('desks-grid').should('be.visible');
    snapshot('biurka');
  });

  it('moje rezerwacje', () => {
    cy.login('employee');
    cy.visit('/bookings');
    cy.getByCy('bookings-upcoming').should('be.visible');
    snapshot('rezerwacje');
  });
});
