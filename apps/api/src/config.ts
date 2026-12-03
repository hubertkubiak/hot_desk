export interface Config {
  port: number;
  dbPath: string;
  jwtSecret: string;
  /** Włącza /test/reset i /test/seed. Nigdy poza NODE_ENV=test. */
  testEndpoints: boolean;
  timeZone: string;
  commit: string | null;
  /** Dodatkowe konto pracownika dla testów smoke na produkcji. */
  smokeUser: { email: string; password: string } | null;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  if (env['NODE_ENV'] === 'production' && !env['JWT_SECRET']) {
    throw new Error('JWT_SECRET jest wymagany w produkcji.');
  }

  const smokeEmail = env['SMOKE_USER_EMAIL'];
  const smokePassword = env['SMOKE_USER_PASSWORD'];

  return {
    port: Number(env['PORT'] ?? 3000),
    dbPath: env['DB_PATH'] ?? 'hot-desk.db',
    jwtSecret: env['JWT_SECRET'] ?? 'dev-only-secret',
    testEndpoints: env['NODE_ENV'] === 'test',
    timeZone: env['APP_TIME_ZONE'] ?? 'Europe/Warsaw',
    commit: env['RENDER_GIT_COMMIT'] ?? env['GIT_COMMIT'] ?? null,
    smokeUser: smokeEmail && smokePassword ? { email: smokeEmail, password: smokePassword } : null,
  };
}
