/**
 * Dodaje liczniki Istanbul do gotowego buildu frontu, żeby E2E zbierały pokrycie.
 * Builder `application` (esbuild) nie ma opcji instrumentacji, więc instrumentujemy wynik
 * i przez mapy źródeł wracamy do plików TypeScript.
 * Użycie: node scripts/instrument.mjs <katalog z buildem> <katalog projektu frontu>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createInstrumenter } from 'istanbul-lib-instrument';

/** Kod aplikacji, bez bibliotek z node_modules. */
const isAppSource = (source) => source.startsWith('src/') && source.endsWith('.ts');

/**
 * Angular zapisuje w mapach ścieżki względem projektu, a nie względem pliku mapy.
 * Ścieżki bezwzględne wskazują w raporcie prawdziwe pliki niezależnie od tego, skąd czytamy mapę.
 */
export function absolutizeSources(map, projectDir) {
  return { ...map, sources: map.sources.map((source) => resolve(projectDir, source)) };
}

export function instrumentBuild(buildDir, projectDir) {
  const instrumenter = createInstrumenter({ esModules: true, produceSourceMap: false });
  const instrumented = [];
  for (const file of readdirSync(buildDir).filter((name) => name.endsWith('.js'))) {
    const path = join(buildDir, file);
    const map = JSON.parse(readFileSync(`${path}.map`, 'utf8'));
    if (!map.sources.some(isAppSource)) continue;

    const code = readFileSync(path, 'utf8');
    writeFileSync(
      path,
      instrumenter.instrumentSync(code, resolve(path), absolutizeSources(map, projectDir)),
    );
    instrumented.push(file);
  }
  if (instrumented.length === 0) {
    throw new Error(`Brak kodu aplikacji z mapami źródeł w ${buildDir}`);
  }
  return instrumented;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [buildDir, projectDir] = process.argv.slice(2);
  if (!buildDir || !projectDir) {
    throw new Error('Użycie: node scripts/instrument.mjs <katalog z buildem> <katalog projektu>');
  }
  const files = instrumentBuild(buildDir, projectDir);
  console.log(`Zinstrumentowane pliki: ${files.length}`);
}
