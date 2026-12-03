import type { Booking, DesksPage, AuthSession } from './contracts';
import { DATES, isProduction, TOKEN_KEY, type Role } from './data';

interface SeedData {
  bookings?: {
    deskCode: string;
    userEmail: string;
    date: string;
    status?: 'active' | 'cancelled';
  }[];
  desks?: {
    code: string;
    floor: number;
    hasMonitor?: boolean;
    nearWindow?: boolean;
    isActive?: boolean;
  }[];
}

Cypress.Commands.add('loginViaApi', (role) => {
  const prefix = role === 'admin' ? 'ADMIN' : 'EMPLOYEE';
  return cy
    .env([`${prefix}_EMAIL`, `${prefix}_PASSWORD`])
    .then((env) =>
      cy.request<AuthSession>({
        method: 'POST',
        url: '/api/auth/login',
        body: { email: env[`${prefix}_EMAIL`], password: env[`${prefix}_PASSWORD`] },
        log: false,
      }),
    )
    .its('body', { log: false });
});

Cypress.Commands.add('login', (role) => {
  cy.session(
    ['hotdesk', role],
    () => {
      cy.loginViaApi(role).then(({ token }) => {
        window.localStorage.setItem(TOKEN_KEY, token);
      });
    },
    {
      // Reset bazy odtwarza te same identyfikatory, dlatego token przeżywa go i sesję można
      // współdzielić między specami. validate() łapie wypadek, gdyby to przestało być prawdą.
      validate() {
        cy.window({ log: false }).then((win) => {
          cy.request({
            url: '/api/auth/me',
            headers: { Authorization: `Bearer ${win.localStorage.getItem(TOKEN_KEY)}` },
            log: false,
          });
        });
      },
      cacheAcrossSpecs: true,
    },
  );
});

Cypress.Commands.add('submitLoginForm', (email, password) => {
  cy.getByCy('login-email').type(email);
  cy.getByCy('login-password').type(password, { log: false });
  // click() sam czeka, aż walidacja odblokuje przycisk. type('...{enter}') by nie czekało.
  cy.getByCy('login-submit').click();
});

Cypress.Commands.add('apiAs', (role, options) => {
  return cy.loginViaApi(role).then(({ token }) =>
    cy.request({
      failOnStatusCode: false,
      ...options,
      headers: { Authorization: `Bearer ${token}` },
    }),
  );
});

Cypress.Commands.add('cancelOwnBookings', () => {
  cy.request('/api/meta').then(({ body: { today } }) => {
    cy.apiAs('employee', { url: '/api/bookings/mine' }).then(({ body }) => {
      (body as Booking[])
        .filter((booking) => booking.date >= today)
        .forEach(({ id }) => {
          cy.apiAs('employee', { method: 'DELETE', url: `/api/bookings/${id}` });
        });
    });
  });
});

Cypress.Commands.add('resetDb', ({ now = DATES.today } = {}) => {
  if (isProduction()) {
    // Na produkcji nie ma /test/*. Czysty stan oznacza brak rezerwacji konta smoke.
    cy.cancelOwnBookings();
    return;
  }
  cy.request('POST', '/test/reset', { now });
});

Cypress.Commands.add('seed', (data: SeedData) => {
  cy.request('POST', '/test/seed', data);
});

Cypress.Commands.add('bookDeskViaApi', (deskCode, date, role = 'admin') => {
  cy.apiAs(role, { url: '/api/desks', qs: { date, pageSize: 50 } }).then(({ body }) => {
    const desk = (body as DesksPage).items.find(({ code }) => code === deskCode);
    expect(desk, `biurko ${deskCode}`).to.exist;
    cy.apiAs(role, { method: 'POST', url: '/api/bookings', body: { deskId: desk?.id, date } })
      .its('status')
      .should('eq', 201);
  });
});

Cypress.Commands.add('pickDate', (date) => {
  cy.getByCy('date-input').click();
  // Datepicker ignoruje zamknięcie w trakcie animacji otwierania, a Cypress klika szybciej
  // niż człowiek. Czekamy na stan (brak animacji), a nie na czas.
  cy.getCalendarDay(date).should(($day) => {
    const popup = $day.closest('mat-datepicker-content').get(0);
    expect(popup?.getAnimations(), 'trwające animacje kalendarza').to.be.empty;
  });
  cy.getCalendarDay(date).click();
  cy.getCalendarDay(date).should('not.exist');
});

Cypress.Commands.add('confirmDialog', () => {
  cy.getByCy('confirm-accept').click();
  cy.getByCy('confirm-dialog').should('not.exist');
});

Cypress.Commands.add('assertAccessible', () => {
  // W połowie przejścia tekst jest półprzezroczysty i axe zgłasza fałszywy brak kontrastu.
  cy.document().should((doc) => {
    expect(doc.getAnimations(), 'trwające animacje').to.be.empty;
  });
  // npm workspaces trzymają axe-core w katalogu głównym repo.
  cy.injectAxe({ axeCorePath: '../node_modules/axe-core/axe.min.js' });
  cy.checkA11y(undefined, { includedImpacts: ['serious', 'critical'] }, (violations) => {
    cy.task(
      'table',
      violations.map(({ id, impact, help, nodes }) => ({
        id,
        impact,
        help,
        elementy: nodes.map(({ target }) => target.join(' ')).join(', '),
      })),
    );
  });
});

declare global {
  namespace Cypress {
    interface Chainable {
      /** Czyści bazę, wgrywa seed i zamraża „dziś” w API (domyślnie 2026-03-02). */
      resetDb(options?: { now?: string }): Chainable<void>;
      /** Dogrywa dane konkretnego scenariusza, także takie, których API nie przyjmie (np. przeszłość). */
      seed(data: SeedData): Chainable<void>;
      /** Loguje przez API i zapamiętuje sesję (cy.session). Interfejs logowania ma własny spec. */
      login(role: Role): Chainable<void>;
      /** Wypełnia i wysyła formularz. Tylko dla specs/auth. */
      submitLoginForm(email: string, password: string): Chainable<void>;
      loginViaApi(role: Role): Chainable<AuthSession>;
      /** Żądanie do API z pominięciem UI. Nie przerywa testu przy 4xx/5xx. */
      apiAs(
        role: Role,
        options: Partial<Cypress.RequestOptions>,
      ): Chainable<Cypress.Response<unknown>>;
      /** Rezerwuje biurko jako ktoś inny, domyślnie admin. */
      bookDeskViaApi(deskCode: string, date: string, role?: Role): Chainable<void>;
      cancelOwnBookings(): Chainable<void>;
      /** Otwiera kalendarz i wybiera dzień. */
      pickDate(date: string): Chainable<void>;
      confirmDialog(): Chainable<void>;
      /** axe na bieżącym widoku: zero naruszeń serious i critical. */
      assertAccessible(): Chainable<void>;
    }
  }
}
