// Czyta go @cypress/code-coverage, gdy `npm run e2e:coverage` zbiera pokrycie frontu.
const { resolve } = require('node:path');

module.exports = {
  // Liczniki wskazują pliki TypeScript w całym repo, a nyc odrzuca ścieżki spoza `cwd`.
  // Względne `cwd` nyc liczy od katalogu, z którego go uruchomiono, stąd ścieżka bezwzględna.
  cwd: resolve(__dirname, '..'),
  // Filtr działa dopiero po przejściu przez mapy źródeł, na plikach .ts, a nie na chunkach buildu.
  excludeAfterRemap: true,
  exclude: ['**/node_modules/**', '**/*.spec.ts', '**/*.cy.ts'],
  // Bezwzględne, bo plugin liczy je od e2e/, a `npx nyc report` od `cwd`.
  'temp-dir': resolve(__dirname, 'artifacts/.nyc_output'),
  'report-dir': resolve(__dirname, 'artifacts/coverage'),
  reporter: ['html', 'lcov', 'json-summary', 'text-summary'],
};
