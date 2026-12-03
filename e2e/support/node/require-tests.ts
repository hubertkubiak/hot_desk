/** Cypress uznaje przebieg bez testów za zielony. Dla nas to awaria konfiguracji. */
export function requireTests(on: Cypress.PluginEvents): void {
  on('after:run', (results) => {
    if (results && 'totalTests' in results && results.totalTests === 0) {
      throw new Error('Nie uruchomiono żadnego testu. Sprawdź konfigurację, --spec i grepTags.');
    }
  });
}
