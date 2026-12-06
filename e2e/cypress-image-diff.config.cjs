// Czyta go cypress-image-diff-js z katalogu, w którym działa Cypress (e2e/).
module.exports = {
  ROOT_DIR: 'visual',
  // visual/snapshots/baseline trafia do repo, comparison i diff to wynik przebiegu.
  SCREENSHOTS_DIR: 'snapshots',
  REPORT_DIR: 'report',
  // Antyaliasing fontów potrafi przesunąć pojedyncze piksele, a zmiana układu to procenty.
  FAILURE_THRESHOLD: 0.001,
  // Lokalnie brak wzorca tworzy go, a w CI oznacza zapomniany commit z wzorcem.
  FAIL_ON_MISSING_BASELINE: process.env.CI === 'true',
  CYPRESS_SCREENSHOT_OPTIONS: { capture: 'viewport', overwrite: true },
};
