import { QUEUES, type BossClient } from './queue';

/** Run only in the dedicated migration service, with the migration DB identity. */
async function bootstrap(): Promise<void> {
  const connectionString = process.env.DATABASE_URL_MIGRATION;
  if (!connectionString) throw new Error('DATABASE_URL_MIGRATION est requis pour préparer les files.');
  const schema = process.env.PGBOSS_SCHEMA || 'pgboss';
  if (!/^[a-z_][a-z0-9_]{0,49}$/.test(schema)) throw new Error('PGBOSS_SCHEMA invalide.');
  const moduleName = 'pg-boss';
  const { PgBoss } = await import(moduleName) as { PgBoss: new (options: object) => BossClient };
  const boss = new PgBoss({ connectionString, schema, migrate: true, max: 2 });
  boss.on('error', (error) => console.error(JSON.stringify({ event: 'jobs-bootstrap-error', errorType: error.name })));
  try {
    await boss.start();
    for (const queue of QUEUES) await boss.createQueue(queue, { retryLimit: 2, retryDelay: 30, retryBackoff: true, expireInSeconds: 300, retentionSeconds: 604800 });
    console.log(JSON.stringify({ event: 'jobs-bootstrap-complete', queues: [...QUEUES], schema }));
  } finally { await boss.stop({ graceful: true }); }
}
bootstrap().catch((error: unknown) => { console.error(JSON.stringify({ event: 'jobs-bootstrap-failed', errorType: error instanceof Error ? error.name : 'UnknownError' })); process.exitCode = 1; });
