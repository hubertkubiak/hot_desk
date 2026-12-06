import { defineConfig } from 'cypress';
import getCompareSnapshotsPlugin from 'cypress-image-diff-js/plugin';
import base from './cypress.config';
import { enlargeHeadlessWindow } from './support/node/window-size';

/**
 * Regresja wizualna. Działa tylko w kontenerze `visual` z docker-compose.ci.yml, bo wzorce
 * zależą od przeglądarki i renderowania fontów: Windows, macOS i Linux dałyby inne piksele.
 */
export default defineConfig({
  ...base,
  e2e: {
    ...base.e2e,
    specPattern: 'visual/**/*.cy.ts',
    supportFile: 'support/visual.ts',
    video: false,
    async setupNodeEvents(on, config) {
      const merged = getCompareSnapshotsPlugin(
        on,
        (await base.e2e?.setupNodeEvents?.(on, config)) ?? config,
      );
      // Plugin ustawia okno równe viewportowi, a wtedy pasek Cypressa zabiera miejsce i zrzut
      // jest zeskalowany. Chrome bierze ostatnie --window-size, więc przywracamy większe okno.
      enlargeHeadlessWindow(on);
      return merged;
    },
  },
});
