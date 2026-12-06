import '@cypress/code-coverage/support';
import { register as registerGrep } from '@cypress/grep';
import 'cypress-axe';
import './commands';
import { isProduction } from './data';
import './queries';

registerGrep();

// Lokalnie stan zostaje po teście, żeby dało się go obejrzeć, a sprząta kolejny beforeEach.
// Produkcja nie ma „kolejnego testu”, więc tam oddajemy zarezerwowane biurka od razu.
afterEach(() => {
  if (isProduction()) cy.cancelOwnBookings();
});
