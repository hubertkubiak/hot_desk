import { DATES } from '../../support/data';

const DESKS = { method: 'GET', pathname: '/api/desks' } as const;

describe('Lista biurek', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.login('employee');
  });

  it('pokazuje biurka na najbliższy dzień roboczy', { tags: '@smoke' }, () => {
    cy.intercept(DESKS).as('desks');
    cy.visit('/desks');

    cy.wait('@desks').its('response.statusCode').should('eq', 200);
    cy.getByCy('desk-card').should('have.length', 8);
    cy.getByCy('desk-card').first().getByCy('desk-code').should('not.be.empty');
    cy.getByCy('page-info').should('contain.text', 'Strona 1 z');
  });

  it('odróżnia biurka wolne, zajęte i moje', () => {
    cy.bookDeskViaApi('A-103', DATES.today, 'employee');
    cy.visit('/desks');

    cy.getByCy('desks-day').should('have.text', 'poniedziałek, 2 marca');
    cy.getItem('desk-card', 'A-101').within(() => {
      cy.getByCy('desk-status').should('have.text', 'Wolne');
      cy.getByCy('desk-feature-monitor').should('be.visible');
      cy.getByCy('desk-feature-window').should('be.visible');
      cy.getByCy('desk-book').should('be.enabled');
    });
    cy.getItem('desk-card', 'A-102').within(() => {
      cy.getByCy('desk-status').should('have.text', 'Zajęte');
      cy.getByCy('desk-book').should('not.exist');
    });
    cy.getItem('desk-card', 'A-103').within(() => {
      cy.getByCy('desk-status').should('have.text', 'Twoje');
      cy.getByCy('desk-book').should('not.exist');
    });
  });

  it('w weekend otwiera się na poniedziałek', () => {
    cy.resetDb({ now: DATES.saturday });
    cy.visit('/desks');
    cy.getByCy('desks-day').should('have.text', 'poniedziałek, 9 marca');
  });

  it('paginacja przechodzi przez wszystkie biurka i pamięta stronę', () => {
    cy.visit('/desks');
    cy.getByCy('page-info').should('have.text', 'Strona 1 z 3');
    cy.getByCy('page-prev').should('be.disabled');

    cy.getByCy('page-next').click();
    cy.getByCy('page-info').should('have.text', 'Strona 2 z 3');
    cy.getByCy('desk-code').first().should('have.text', 'B-201');

    cy.getByCy('page-next').click();
    cy.getByCy('page-info').should('have.text', 'Strona 3 z 3');
    cy.getByCy('page-next').should('be.disabled');
    cy.location('search').should('eq', '?page=3');

    cy.reload();
    cy.getByCy('page-info').should('have.text', 'Strona 3 z 3');
    cy.go('back');
    cy.getByCy('page-info').should('have.text', 'Strona 2 z 3');
  });

  it('strona spoza zakresu wraca na ostatnią istniejącą', () => {
    cy.visit('/desks?page=99');
    cy.getByCy('page-info').should('have.text', 'Strona 3 z 3');
    cy.location('search').should('eq', '?page=3');
    cy.getByCy('desks-empty').should('not.exist');
  });

  it('nieaktywne biurko jest niewidoczne', () => {
    cy.visit('/desks?page=3');
    // 7 zamiast 8 kart: C-308 jest w seedzie wyłączone z użytku.
    cy.getByCy('desk-card').should('have.length', 7);
    cy.getItem('desk-card', 'C-307').should('exist');
    cy.getItem('desk-card', 'C-308').should('not.exist');
  });

  describe('stany sieci', () => {
    it('szkielet widać dokładnie do nadejścia odpowiedzi', () => {
      // Odpowiedź wstrzymuje sam test, więc nie ma tu żadnych opóźnień w milisekundach.
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      cy.intercept(DESKS, () => gate).as('desks');
      cy.visit('/desks');

      cy.getByCy('desks-loading').should('be.visible');
      cy.getByCy('desks-grid').should('not.exist');
      cy.then(() => release());

      cy.wait('@desks');
      cy.getByCy('desks-grid').should('be.visible');
      cy.getByCy('desks-loading').should('not.exist');
    });

    it('po błędzie 500 „Spróbuj ponownie” pobiera prawdziwe dane', () => {
      cy.intercept({ ...DESKS, times: 1 }, { statusCode: 500, fixture: 'error-server.json' }).as(
        'failed',
      );
      cy.visit('/desks');
      cy.wait('@failed');
      cy.getByCy('desks-error').should('contain.text', 'Nie udało się pobrać biurek.');
      cy.getByCy('desks-grid').should('not.exist');

      cy.getByCy('desks-retry').click();
      cy.getByCy('desk-card').should('have.length', 8);
      cy.getByCy('desks-error').should('not.exist');
    });

    it('awaria metadanych też daje się ponowić', () => {
      // Nie forceNetworkError: Chrome sam ponawia zerwane połączenie i zużywa `times: 1`.
      cy.intercept(
        { pathname: '/api/meta', times: 1 },
        { statusCode: 503, fixture: 'error-server.json' },
      );
      cy.visit('/desks');
      cy.getByCy('desks-retry').click();
      cy.getByCy('desk-card').should('have.length', 8);
    });
  });
});
