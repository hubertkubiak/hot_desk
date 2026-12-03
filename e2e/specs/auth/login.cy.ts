describe('Logowanie', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.intercept('POST', '/api/auth/login').as('login');
  });

  it('poprawne dane prowadzą do listy biurek', { tags: '@smoke' }, () => {
    cy.visit('/login');
    cy.env(['EMPLOYEE_EMAIL', 'EMPLOYEE_PASSWORD']).then((env) => {
      cy.submitLoginForm(env['EMPLOYEE_EMAIL'], env['EMPLOYEE_PASSWORD']);
    });

    cy.wait('@login').its('response.statusCode').should('eq', 200);
    cy.location('pathname').should('eq', '/desks');
    cy.getByCy('user-name').should('be.visible').and('not.be.empty');
  });

  it('błędne hasło pokazuje komunikat i zostawia formularz do poprawy', () => {
    cy.visit('/login');
    cy.submitLoginForm('anna@hotdesk.test', 'zle-haslo');

    cy.wait('@login').its('response.statusCode').should('eq', 401);
    cy.getByCy('login-error').should('have.text', 'Nieprawidłowy e-mail lub hasło');
    cy.location('pathname').should('eq', '/login');
    cy.getByCy('login-email').should('have.value', 'anna@hotdesk.test');
    cy.getByCy('login-submit').should('be.enabled');
  });

  it('waliduje pola, zanim cokolwiek wyśle', () => {
    cy.visit('/login');
    cy.getByCy('login-submit').should('be.disabled');

    cy.getByCy('login-email').focus();
    cy.getByCy('login-email').blur();
    cy.getByCy('login-email-error').should('have.text', 'Podaj e-mail');

    cy.getByCy('login-email').type('to-nie-email');
    cy.getByCy('login-password').focus();
    cy.getByCy('login-password').blur();
    cy.getByCy('login-email-error').should('have.text', 'Nieprawidłowy format e-maila');
    cy.getByCy('login-password-error').should('have.text', 'Podaj hasło');
    cy.getByCy('login-submit').should('be.disabled');

    cy.getByCy('login-email').clear();
    cy.getByCy('login-email').type('anna@hotdesk.test');
    cy.getByCy('login-password').type('Test1234!');
    cy.getByCy('login-submit').should('be.enabled');
    cy.get('@login.all').should('have.length', 0);

    // Dopiero poprawny formularz da się wysłać Enterem.
    cy.getByCy('login-password').type('{enter}');
    cy.wait('@login').its('response.statusCode').should('eq', 200);
  });

  it('brak połączenia nie wygląda jak złe hasło', () => {
    cy.intercept('POST', '/api/auth/login', { forceNetworkError: true });
    cy.visit('/login');
    cy.submitLoginForm('anna@hotdesk.test', 'Test1234!');

    cy.getByCy('login-error').should('contain.text', 'Coś poszło nie tak');
    cy.getByCy('login-submit').should('be.enabled');
  });
});
