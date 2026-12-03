import { defineConfig } from 'cypress';
import { resolve } from 'node:path';
import { requireTests } from '../../e2e/support/node/require-tests';

export default defineConfig({
  component: {
    devServer: {
      framework: 'angular',
      bundler: 'webpack',
      options: {
        projectConfig: {
          root: 'apps/web',
          sourceRoot: 'apps/web/src',
          buildOptions: {
            // npm workspaces: pakiety (i typy Cypressa) leżą w node_modules katalogu głównego.
            workspaceRoot: resolve(import.meta.dirname, '../..'),
            tsConfig: 'tsconfig.cy.json',
            inlineStyleLanguage: 'scss',
            styles: [
              'node_modules/@fontsource-variable/inter/index.css',
              'apps/web/src/styles.scss',
            ],
          },
        },
      },
    },
    specPattern: 'src/**/*.cy.ts',
    supportFile: 'cypress/support/component.ts',
    indexHtmlFile: 'cypress/support/component-index.html',
    screenshotsFolder: 'artifacts/screenshots',
    videosFolder: 'artifacts/videos',
    viewportWidth: 420,
    viewportHeight: 560,
    retries: { runMode: 1, openMode: 0 },
    setupNodeEvents(on) {
      requireTests(on);
    },
  },
});
