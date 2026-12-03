import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FLAKY_DIR = 'artifacts/flaky';

/** Hooki w procesie Node: sprzątanie wideo, wykrywanie niestabilnych testów i log naruszeń axe. */
export function registerReporting(on: Cypress.PluginEvents): void {
  on('after:spec', (spec, results) => {
    // W trybie `cypress open` wyników nie ma.
    if (!results) return;

    const hadFailedAttempt = results.tests.some((test) =>
      test.attempts.some((attempt) => attempt.state === 'failed'),
    );
    if (results.video && !hadFailedAttempt) rmSync(results.video, { force: true });

    const flaky = results.tests
      .filter((test) => test.state === 'passed' && test.attempts.length > 1)
      .map((test) => ({
        spec: spec.relative,
        title: test.title.join(' › '),
        attempts: test.attempts.length,
      }));
    if (flaky.length > 0) {
      mkdirSync(FLAKY_DIR, { recursive: true });
      const file = `${spec.relative.replace(/[^a-z0-9]+/gi, '-')}.json`;
      writeFileSync(join(FLAKY_DIR, file), JSON.stringify(flaky, null, 2));
    }
  });

  on('task', {
    table(rows: Record<string, unknown>[]) {
      console.table(rows);
      return null;
    },
  });
}
