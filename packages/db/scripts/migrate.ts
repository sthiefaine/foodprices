import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

if (!process.env.DATABASE_URL_MIGRATION) {
  console.error('DATABASE_URL_MIGRATION est obligatoire pour les migrations.');
  process.exitCode = 1;
} else {
  const require = createRequire(import.meta.url);
  const config = resolve(dirname(fileURLToPath(import.meta.url)), '../prisma.config.ts');
  const result = spawnSync(process.execPath, [require.resolve('prisma'), 'migrate', 'deploy', '--config', config], {
    stdio: 'inherit', env: process.env,
  });
  if (result.error) console.error('Impossible de démarrer Prisma Migrate.');
  process.exitCode = result.status ?? 1;
}
