/**
 * Zapisuje czasy speców z raportów mochawesome, żeby kolejny podział na shardy był równy.
 * Nowe pomiary nadpisują stare, specy bez pomiaru zachowują poprzedni czas,
 * a usunięte specy znikają z pliku.
 * Użycie: node scripts/timings.mjs <katalog z artefaktami> <plik czasów>
 */
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Na Windowsie raporty i glob dają `\`, a w CI `/`. */
export const normalizeSpec = (file) => file.replaceAll('\\', '/');

/** Raport mochawesome powstaje dla każdego speca osobno, a jego `duration` to czas w ms. */
export function collectTimings(reports) {
  const timings = {};
  for (const { stats, results } of reports) {
    const file = results[0]?.file || results[0]?.fullFile;
    if (file) timings[normalizeSpec(file)] = stats.duration;
  }
  return timings;
}

export function mergeTimings(previous, measured, existingSpecs) {
  const merged = { ...previous, ...measured };
  return Object.fromEntries(
    existingSpecs.filter((spec) => spec in merged).map((spec) => [spec, merged[spec]]),
  );
}

export const readTimings = (file) =>
  existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [root, output] = process.argv.slice(2);
  if (!root || !output) {
    throw new Error('Użycie: node scripts/timings.mjs <katalog z artefaktami> <plik czasów>');
  }
  const reports = globSync(`${root}/**/results/*.json`).map((file) =>
    JSON.parse(readFileSync(file, 'utf8')),
  );
  const specs = globSync('specs/**/*.cy.ts').map(normalizeSpec).sort();
  const timings = mergeTimings(readTimings(output), collectTimings(reports), specs);
  writeFileSync(output, `${JSON.stringify(timings, null, 2)}\n`);
  console.log(`Czasy speców: ${Object.keys(timings).length}/${specs.length}`);
}
