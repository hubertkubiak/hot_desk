/**
 * Dzieli specy między maszyny CI bez płatnego Cypress Cloud.
 * Użycie: node scripts/shard.mjs <numer od 1> <liczba shardów> [plik czasów]
 */
import { globSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { normalizeSpec, readTimings } from './timings.mjs';

/**
 * Cypress przed każdym specem bundluje go i przeładowuje przeglądarkę. Raport tego nie mierzy,
 * a przy krótkich specach to istotna część czasu sharda.
 */
export const SPEC_OVERHEAD_MS = 3000;
/** Czas testu, gdy nie ma jeszcze żadnego pomiaru. */
const DEFAULT_TEST_MS = 500;

/** Zachłannie: najcięższy spec trafia zawsze do najmniej obciążonego sharda. */
export function splitIntoShards(specs, total) {
  const shards = Array.from({ length: total }, () => ({ weight: 0, files: [] }));
  const ordered = [...specs].sort(
    (a, b) => b.weight - a.weight || a.file.localeCompare(b.file, 'en'),
  );
  for (const { file, weight } of ordered) {
    const lightest = shards.reduce((min, shard) => (shard.weight < min.weight ? shard : min));
    lightest.files.push(file);
    lightest.weight += weight;
  }
  return shards.map(({ files }) => files);
}

export const countTests = (source) => source.match(/\bit\(/g)?.length ?? 0;

/**
 * Waga to czas speca z poprzednich przebiegów. Nowy spec bez pomiaru dostaje szacunek:
 * liczbę testów razy średni czas testu ze speców, które już zmierzyliśmy.
 */
export function weighSpecs(specs, timings) {
  const measured = specs.filter(({ file }) => file in timings);
  const measuredTests = measured.reduce((sum, { tests }) => sum + tests, 0);
  const perTest = measuredTests
    ? measured.reduce((sum, { file }) => sum + timings[file], 0) / measuredTests
    : DEFAULT_TEST_MS;
  return specs.map(({ file, tests }) => ({
    file,
    weight: SPEC_OVERHEAD_MS + (timings[file] ?? tests * perTest),
  }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [index, total] = process.argv.slice(2, 4).map(Number);
  if (!(index >= 1 && index <= total)) {
    throw new Error('Użycie: node scripts/shard.mjs <numer od 1> <liczba shardów> [plik czasów]');
  }
  const specs = globSync('specs/**/*.cy.ts').map((file) => ({
    file: normalizeSpec(file),
    tests: countTests(readFileSync(file, 'utf8')),
  }));
  const weighed = weighSpecs(specs, readTimings(process.argv[4] ?? 'timings.json'));
  console.log(splitIntoShards(weighed, total)[index - 1].join(','));
}
