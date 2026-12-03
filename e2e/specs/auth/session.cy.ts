import { TOKEN_KEY } from '../../support/data';

const storedToken = () => cy.window().then((win) => win.localStorage.getItem(TOKEN_KEY));

describe('Sesja', () => {
  beforeEach(() => {
    cy.resetDb();
  });

  it('gość trafia na logowanie, a potem tam, dokąd szedł', () => {
    cy.visit('/bookings?ref=mail');
    cy.location().should(({ pathname, search }) => {
      expect(pathname).to.eq('/login');
      expect(new URLSearchParams(search).get('returnUrl')).to.eq('/bookings?ref=mail');
    });

    cy.submitLoginForm('anna@hotdesk.test', 'Test1234!');
    cy.location('pathname').should('eq', '/bookings');
    cy.location('search').should('eq', '?ref=mail');
  });

  it('odświeżenie strony nie wylogowuje', () => {
    cy.login('employee');
    cy.visit('/desks');
    cy.getByCy('user-name').should('have.text', 'Anna Nowak');
    cy.reload();
    cy.getByCy('user-name').should('have.text', 'Anna Nowak');
  });

  it('wylogowanie czyści sesję i zamyka chronione strony', () => {
    cy.login('employee');
    cy.visit('/desks');
    cy.getByCy('logout').click();

    cy.location('pathname').should('eq', '/login');
    cy.getByCy('toolbar').should('not.exist');
    storedToken().should('be.null');

    cy.visit('/desks');
    cy.location('pathname').should('eq', '/login');
  });

  it('token wygasły w trakcie pracy przekierowuje na logowanie', () => {
    cy.login('employee');
    cy.visit('/desks');
    cy.getByCy('desks-grid').should('be.visible');

    cy.intercept('GET', '/api/bookings/mine', {
      statusCode: 401,
      fixture: 'error-unauthorized.json',
    }).as('expired');
    cy.getByCy('nav-bookings').click();

    cy.wait('@expired');
    cy.location('pathname').should('eq', '/login');
    cy.location('search').should('contain', 'returnUrl=%2Fbookings');
    storedToken().should('be.null');
  });

  it('token nieważny już przy starcie aplikacji też przekierowuje', () => {
    cy.visit('/bookings', {
      onBeforeLoad: (win) => win.localStorage.setItem(TOKEN_KEY, 'podrobiony'),
    });
    cy.location('pathname').should('eq', '/login');
    cy.location('search').should('contain', 'returnUrl=%2Fbookings');
    storedToken().should('be.null');
  });
});
