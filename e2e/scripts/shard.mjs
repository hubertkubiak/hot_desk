/**
 * Dzieli specy między maszyny CI bez płatnego Cypress Cloud.
 * Użycie: node scripts/shard.mjs <numer od 1> <liczba shardów>
 */
import { globSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';
import { pathToFileURL } from 'node:url';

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

/** Waga to liczba testów. Nie wymaga historii czasów, a przy krótkich testach wystarcza. */
export const countTests = (source) => source.match(/\bit\(/g)?.length ?? 0;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [index, total] = process.argv.slice(2).map(Number);
  if (!(index >= 1 && index <= total)) {
    throw new Error('Użycie: node scripts/shard.mjs <numer od 1> <liczba shardów>');
  }
  const specs = globSync('specs/**/*.cy.ts').map((file) => ({
    file: file.split(sep).join('/'),
    weight: countTests(readFileSync(file, 'utf8')),
  }));
  console.log(splitIntoShards(specs, total)[index - 1].join(','));
}
