import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDb } from './db.js';
import { Clock } from './domain/clock.js';
import { seedIfEmpty } from './seed.js';

const config = loadConfig();
const db = openDb(config.dbPath);
const clock = new Clock(config.timeZone);
seedIfEmpty(db, clock.today(), config.smokeUser);

const server = createApp({ db, clock, config }).listen(config.port, () => {
  const mode = config.testEndpoints ? ' (tryb testowy: /test/* włączone)' : '';
  console.log(`API działa na porcie ${config.port}${mode}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}
