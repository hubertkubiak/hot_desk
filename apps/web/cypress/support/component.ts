import { mount } from 'cypress/angular';
// Te same zapytania (getByCy, getCalendarDay…) co w E2E.
import '../../../../e2e/support/queries';
import { providePolishDates } from '../../src/app/shared/date-providers';

/** Każdy komponent dostaje te same polskie daty co aplikacja. */
const mountWithApp: typeof mount = (component, config = {}) =>
  mount(component, { ...config, providers: [providePolishDates(), ...(config.providers ?? [])] });

Cypress.Commands.add('mount', mountWithApp);

declare global {
  namespace Cypress {
    interface Chainable {
      mount: typeof mount;
    }
  }
}
