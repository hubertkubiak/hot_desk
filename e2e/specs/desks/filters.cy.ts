import type { DesksPage } from '../../support/contracts';

const selectFloor = (floor: string) => {
  cy.getByCy('filter-floor').click();
  cy.getByCy(`filter-floor-${floor}`).click();
};

describe('Filtry biurek', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.login('employee');
    cy.visit('/desks');
    cy.getByCy('desks-grid').should('be.visible');
    cy.intercept({ method: 'GET', pathname: '/api/desks' }).as('filtered');
  });

  it('piętro', () => {
    selectFloor('2');

    cy.wait('@filtered').its('request.query').should('include', { floor: '2', page: '1' });
    cy.getByCy('desk-floor')
      .should('have.length', 8)
      .each(($floor) => expect($floor.text()).to.eq('Piętro 2'));
    cy.getByCy('page-info').should('have.text', 'Strona 1 z 1');
  });

  const features = [
    { name: 'monitor', control: 'filter-monitor', feature: 'desk-feature-monitor' },
    { name: 'przy oknie', control: 'filter-window', feature: 'desk-feature-window' },
  ];
  features.forEach(({ name, control, feature }) => {
    it(`cecha: ${name}`, () => {
      cy.getControl(control).check();

      cy.wait('@filtered')
        .its('response.body')
        .should((body: DesksPage) => expect(body.total).to.eq(12));
      cy.getByCy('page-info').should('have.text', 'Strona 1 z 2');
      cy.getByCy('desk-card').should('have.length', 8);
      cy.getByCy(feature).should('have.length', 8);
    });
  });

  it('kombinacja filtrów przeżywa odświeżenie i przycisk Wstecz', () => {
    selectFloor('1');
    cy.getControl('filter-monitor').check();
    cy.getControl('filter-window').check();

    const assertFiltered = () => {
      cy.location('search').should('eq', '?floor=1&monitor=true&window=true');
      cy.getByCy('filter-floor').should('contain.text', 'Piętro 1');
      cy.getControl('filter-monitor').should('be.checked');
      cy.getControl('filter-window').should('be.checked');
      cy.getByCy('desk-code').should(($codes) => {
        expect([...$codes].map((code) => code.innerText)).to.deep.eq(['A-101', 'A-103']);
      });
    };
    assertFiltered();
    cy.reload();
    assertFiltered();

    cy.go('back');
    cy.getControl('filter-window').should('not.be.checked');
    cy.getByCy('desk-card').should('have.length', 4);
  });

  it('zmiana filtra wraca na pierwszą stronę', () => {
    cy.getByCy('page-next').click();
    cy.location('search').should('eq', '?page=2');
    cy.getControl('filter-monitor').check();
    cy.location('search').should('eq', '?monitor=true');
    cy.getByCy('page-info').should('have.text', 'Strona 1 z 2');
  });

  it('pusty wynik proponuje wyczyszczenie filtrów, a data zostaje', () => {
    // Seed nie ma takiej kombinacji, więc pusty wynik jest stubem. Reszta idzie do API.
    cy.intercept(
      { pathname: '/api/desks', query: { floor: '3' } },
      { fixture: 'desks-empty.json' },
    );
    cy.pickDate('2026-03-04');
    selectFloor('3');
    cy.getByCy('desks-empty').should('contain.text', 'Brak biurek dla wybranych filtrów');

    cy.getByCy('filters-clear').click();
    cy.location('search').should('eq', '?date=2026-03-04');
    cy.getByCy('filter-floor').should('contain.text', 'Wszystkie');
    cy.getByCy('desk-card').should('have.length', 8);
  });
});
