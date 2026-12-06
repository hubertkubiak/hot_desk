import codeCoverageTask from '@cypress/code-coverage/task';
import { plugin as grepPlugin } from '@cypress/grep/plugin';
import { defineConfig } from 'cypress';
import { createRequire } from 'node:module';
import { registerReporting } from './support/node/reporting';
import { requireTests } from './support/node/require-tests';
import { enlargeHeadlessWindow } from './support/node/window-size';

const require = createRequire(import.meta.url);

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:4200',
    specPattern: 'specs/**/*.cy.ts',
    supportFile: 'support/e2e.ts',
    fixturesFolder: 'fixtures',
    screenshotsFolder: 'artifacts/screenshots',
    videosFolder: 'artifacts/videos',
    downloadsFolder: 'artifacts/downloads',

    viewportWidth: 1280,
    viewportHeight: 800,

    // Wideo nagrywamy zawsze, ale zostaje tylko po porażce lub powtórce (registerReporting).
    video: true,
    // Powtórka ma nie blokować zespołu, a nie ukrywać problem: każdy flaky test trafia do raportu.
    retries: { runMode: 2, openMode: 0 },

    // Cypress szuka reportera tylko w e2e/node_modules, a npm workspaces trzymają go wyżej.
    reporter: require.resolve('mochawesome'),
    reporterOptions: {
      reportDir: 'artifacts/results',
      reportFilename: '[name]-[datetime]',
      overwrite: false,
      html: false,
      json: true,
      quiet: true,
    },

    // Wartości jawne w przeglądarce (Cypress.expose).
    expose: {
      // 'production' wyłącza /test/* i sprząta tylko po koncie testowym.
      target: 'test',
      // Pokrycie zbiera tylko `npm run e2e:coverage` na zinstrumentowanym buildzie.
      coverage: false,
    },
    // Dane logowania czytamy przez cy.env(), więc nie trafiają do bundla.
    // Nadpisanie w CI: CYPRESS_EMPLOYEE_EMAIL, CYPRESS_EMPLOYEE_PASSWORD itd.
    env: {
      EMPLOYEE_EMAIL: 'anna@hotdesk.test',
      EMPLOYEE_PASSWORD: 'Test1234!',
      ADMIN_EMAIL: 'admin@hotdesk.test',
      ADMIN_PASSWORD: 'Test1234!',
    },

    setupNodeEvents(on, config) {
      registerReporting(on);
      requireTests(on);
      enlargeHeadlessWindow(on);
      grepPlugin(config);
      codeCoverageTask(on, config);
      return config;
    },
  },
});
