import { DATES } from '../../support/data';

describe('Wybór daty', () => {
  beforeEach(() => {
    cy.resetDb();
    cy.login('employee');
  });

  it('kalendarz blokuje weekendy, przeszłość i daty po 14 dniach', () => {
    cy.visit('/desks');
    cy.getByCy('date-input').click();

    [DATES.saturday, DATES.sunday, '2026-03-01', DATES.firstTooLate].forEach((date) => {
      cy.getCalendarDay(date).should('have.attr', 'aria-disabled', 'true');
    });
    [DATES.today, DATES.tomorrow, DATES.lastBookable].forEach((date) => {
      cy.getCalendarDay(date).should('not.have.attr', 'aria-disabled');
    });
  });

  it('zmiana daty pobiera dostępność na ten dzień i trafia do adresu', () => {
    cy.visit('/desks');
    cy.getItem('desk-card', 'A-101').getByCy('desk-status').should('have.text', 'Wolne');

    cy.intercept({ pathname: '/api/desks', query: { date: DATES.tomorrow } }).as('tomorrow');
    cy.pickDate(DATES.tomorrow);

    cy.wait('@tomorrow');
    cy.location('search').should('eq', `?date=${DATES.tomorrow}`);
    cy.getByCy('desks-day').should('have.text', 'wtorek, 3 marca');
    cy.getItem('desk-card', 'A-101').getByCy('desk-status').should('have.text', 'Zajęte');
  });

  [
    { reason: 'weekend', date: DATES.saturday },
    { reason: 'poza oknem', date: DATES.firstTooLate },
    { reason: 'śmieci', date: 'kiedys' },
  ].forEach(({ reason, date }) => {
    it(`zła data w adresie (${reason}) wraca do domyślnej`, () => {
      cy.visit(`/desks?date=${date}`);
      cy.getByCy('desks-day').should('have.text', 'poniedziałek, 2 marca');
      cy.getByCy('desk-card').should('have.length', 8);
    });
  });

  describe('karta otwarta przez noc', () => {
    beforeEach(() => {
      cy.visit('/desks');
      cy.getByCy('desks-day').should('have.text', 'poniedziałek, 2 marca');
      // Mija północ: w API jest już wtorek, a aplikacja wciąż pamięta poniedziałek.
      cy.resetDb({ now: DATES.tomorrow });
      cy.intercept('GET', '/api/meta').as('meta');
    });

    it('nowa data po przejściu na inną stronę', () => {
      cy.getByCy('nav-bookings').click();
      cy.wait('@meta');
      cy.getByCy('nav-desks').click();
      cy.getByCy('desks-day').should('have.text', 'wtorek, 3 marca');
    });

    it('nowa data po powrocie do karty przeglądarki', () => {
      cy.document().then((doc) => doc.dispatchEvent(new Event('visibilitychange')));
      cy.wait('@meta');
      cy.getByCy('desks-day').should('have.text', 'wtorek, 3 marca');
      cy.getByCy('date-input').click();
      cy.getCalendarDay(DATES.today).should('have.attr', 'aria-disabled', 'true');
    });
  });
});
