describe('Dostęp do panelu admina', () => {
  beforeEach(() => {
    cy.resetDb();
  });

  it('pracownik nie wejdzie ani przez UI, ani przez API', { tags: '@smoke' }, () => {
    cy.login('employee');
    ['/admin/desks', '/admin/bookings'].forEach((path) => {
      cy.visit(path);
      cy.location('pathname').should('eq', '/desks');
      cy.getByCy('toast-error').should('contain.text', 'Brak uprawnień');
    });
    cy.getByCy('nav-bookings').should('be.visible');
    cy.getByCy('nav-admin-desks').should('not.exist');

    cy.apiAs('employee', { url: '/api/admin/desks' }).its('status').should('eq', 403);
    cy.apiAs('employee', { method: 'POST', url: '/api/admin/desks', body: {} })
      .its('status')
      .should('eq', 403);
  });

  it('gość dostaje logowanie, a nie informację o uprawnieniach', () => {
    cy.visit('/admin/desks');
    cy.location('pathname').should('eq', '/login');
    cy.getByCy('toast-error').should('not.exist');
    cy.request({ url: '/api/admin/desks', failOnStatusCode: false })
      .its('status')
      .should('eq', 401);
  });

  it('admin widzi oba widoki w nawigacji', () => {
    cy.login('admin');
    cy.visit('/desks');
    cy.getByCy('nav-admin-desks').click();
    cy.location('pathname').should('eq', '/admin/desks');
    cy.getByCy('nav-admin-bookings').click();
    cy.location('pathname').should('eq', '/admin/bookings');
  });
});
