export interface WorkerConfig {
  collectionEnabled: boolean;
  schedulerEnabled: boolean;
  databaseUrl: string | undefined;
  queueSchema: string;
  heartbeatPath: string;
  heartbeatMs: number;
  outboxIntervalMs: number;
}
function booleanFlag(value: string | undefined, name: string): boolean {
  if (value === undefined || value === '' || value === 'false') return false;
  if (value === 'true') return true;
  throw new Error(`${name} doit valoir true ou false.`);
}
function positiveInteger(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value === '') return fallback;
  const result = Number(value);
  if (!Number.isSafeInteger(result) || result < 1000 || result > 3_600_000) throw new Error(`${name} doit être compris entre 1000 et 3600000 ms.`);
  return result;
}
export function readWorkerConfig(env: NodeJS.ProcessEnv = process.env): WorkerConfig {
  const collectionEnabled = booleanFlag(env.COLLECTION_ENABLED, 'COLLECTION_ENABLED');
  const schedulerEnabled = booleanFlag(env.SCHEDULER_ENABLED, 'SCHEDULER_ENABLED');
  const databaseUrl = env.DATABASE_URL_WORKER || env.DATABASE_URL;
  if (schedulerEnabled && !collectionEnabled) throw new Error('La planification exige COLLECTION_ENABLED=true.');
  if (collectionEnabled && !databaseUrl) throw new Error('DATABASE_URL_WORKER est requis pour activer les collectes.');
  if (databaseUrl) {
    const url = new URL(databaseUrl);
    if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('Une connexion PostgreSQL est requise.');
  }
  const queueSchema = env.PGBOSS_SCHEMA || 'pgboss';
  if (!/^[a-z_][a-z0-9_]{0,49}$/.test(queueSchema)) throw new Error('PGBOSS_SCHEMA invalide.');
  return {
    collectionEnabled, schedulerEnabled, databaseUrl, queueSchema,
    heartbeatPath: env.WORKER_HEARTBEAT_PATH || '/tmp/foodprices-worker-heartbeat.json',
    heartbeatMs: positiveInteger(env.WORKER_HEARTBEAT_MS, 30_000, 'WORKER_HEARTBEAT_MS'),
    outboxIntervalMs: positiveInteger(env.OUTBOX_INTERVAL_MS, 5_000, 'OUTBOX_INTERVAL_MS'),
  };
}
