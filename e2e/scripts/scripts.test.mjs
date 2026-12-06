import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { absolutizeSources } from './instrument.mjs';
import { countTests, splitIntoShards } from './shard.mjs';
import { summarize } from './summary.mjs';

const specs = [
  { file: 'a', weight: 8 },
  { file: 'b', weight: 5 },
  { file: 'c', weight: 4 },
  { file: 'd', weight: 1 },
];

test('każdy spec trafia do dokładnie jednego sharda', () => {
  for (const total of [1, 2, 3, 6]) {
    const shards = splitIntoShards(specs, total);
    assert.equal(shards.length, total);
    assert.deepEqual(shards.flat().sort(), ['a', 'b', 'c', 'd']);
  }
});

test('podział jest wyważony i nie zależy od kolejności plików', () => {
  assert.deepEqual(splitIntoShards(specs, 2), [
    ['a', 'd'],
    ['b', 'c'],
  ]);
  assert.deepEqual(splitIntoShards([...specs].reverse(), 2), splitIntoShards(specs, 2));
});

test('liczy testy, a nie inne wywołania', () => {
  assert.equal(countTests("it('a'); it('b'); submit(); cy.visit('/')"), 2);
});

const report = (tests) => ({
  stats: { duration: 1500 },
  results: [{ file: 'specs/x.cy.ts', tests: [], suites: [{ tests, suites: [] }] }],
});

test('podsumowanie sumuje shardy oraz pokazuje porażki i flaky', () => {
  const markdown = summarize(
    [
      report([{ pass: true, fail: false, fullTitle: 'A działa' }]),
      report([{ pass: false, fail: true, fullTitle: 'B działa', err: { message: 'bum\nstos' } }]),
    ],
    [{ title: 'A działa', spec: 'specs/x.cy.ts', attempts: 2 }],
  );
  assert.match(markdown, /❌ E2E: 1\/2/);
  assert.match(markdown, /czas testów na wszystkich shardach: 3 s/);
  assert.match(markdown, /\*\*B działa\*\* \(`specs\/x\.cy\.ts`\)\n {2}> bum$/m);
  assert.match(markdown, /Niestabilne/);
});

test('mapy źródeł wskazują pliki projektu, a nie katalog buildu', () => {
  const map = { version: 3, sources: ['src/app/app.ts', 'node_modules/rxjs/a.js'], mappings: '' };
  assert.deepEqual(absolutizeSources(map, '/repo/apps/web').sources, [
    resolve('/repo/apps/web/src/app/app.ts'),
    resolve('/repo/apps/web/node_modules/rxjs/a.js'),
  ]);
  assert.equal(map.sources[0], 'src/app/app.ts');
});
