/**
 * Scala wyniki shardów (mochawesome + lista flaky) w podsumowanie Markdown.
 * Użycie: node scripts/summary.mjs <katalog z artefaktami>
 */
import { globSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const collectTests = (suite) => [...suite.tests, ...suite.suites.flatMap(collectTests)];

export function summarize(reports, flaky) {
  const specs = reports
    .flatMap((report) => report.results)
    .map((result) => ({ file: result.file || result.fullFile, tests: collectTests(result) }));
  const tests = specs.flatMap(({ file, tests }) => tests.map((test) => ({ ...test, file })));
  const failed = tests.filter((test) => test.fail);
  const passed = tests.filter((test) => test.pass);
  const seconds = Math.round(reports.reduce((sum, { stats }) => sum + stats.duration, 0) / 1000);

  const lines = [
    `## ${failed.length ? '❌' : '✅'} E2E: ${passed.length}/${tests.length} testów przeszło`,
    '',
    `Specy: ${specs.length}. Łączny czas testów na wszystkich shardach: ${seconds} s.`,
  ];
  if (failed.length) {
    lines.push('', '### Porażki', '');
    for (const { file, fullTitle, err } of failed) {
      const reason = (err?.message ?? '').split('\n')[0];
      lines.push(`- **${fullTitle}** (\`${file}\`)`, `  > ${reason}`);
    }
  }
  if (flaky.length) {
    lines.push('', '### ⚠️ Niestabilne: przeszły dopiero po powtórce', '');
    for (const { title, spec, attempts } of flaky) {
      lines.push(`- ${title} (\`${spec}\`), prób: ${attempts}`);
    }
  }
  return lines.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.argv[2] ?? 'artifacts';
  const readAll = (pattern) =>
    globSync(`${root}/${pattern}`).map((file) => JSON.parse(readFileSync(file, 'utf8')));
  const reports = readAll('**/results/*.json');
  if (reports.length === 0) throw new Error(`Brak raportów w ${root}`);
  console.log(summarize(reports, readAll('**/flaky/*.json').flat()));
}
