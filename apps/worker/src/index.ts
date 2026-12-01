import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { retailerSources, commoditySourceRegistry } from '@foodprices/connectors';
import { readWorkerConfig } from './config';
import { dispatchOutboxBatch } from './outbox';
import { createRuntime, handleCommodityJob, handleRetailJob, log } from './runtime';

export async function main(args = process.argv.slice(2)): Promise<void> {
  const dryRun = args.includes('--dry-run');
  const once = args.includes('--once');
  const unknown = args.filter((arg) => !['--dry-run', '--once'].includes(arg));
  if (unknown.length) throw new Error('Argument worker inconnu.');
  const config = readWorkerConfig(dryRun ? { ...process.env, COLLECTION_ENABLED: 'false', SCHEDULER_ENABLED: 'false' } : process.env);
  const status = { state: dryRun ? 'dry-run' : config.collectionEnabled ? 'starting' : 'disabled', collectionEnabled: config.collectionEnabled, schedulerEnabled: config.schedulerEnabled, qualifiedRetailerCount: 0, candidateRetailerCount: retailerSources.length, candidateCommodityCount: commoditySourceRegistry.length, liveObservations: 0 };
  log('worker-status', status);
  if (dryRun) return;

  let state = String(status.state);
  const heartbeat = async () => {
    await mkdir(dirname(config.heartbeatPath), { recursive: true });
    const temporary = `${config.heartbeatPath}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify({ ...status, state, pid: process.pid, timestamp: new Date().toISOString() }), { mode: 0o600 });
    await rename(temporary, config.heartbeatPath);
  };
  await heartbeat();
  if (!config.collectionEnabled) {
    if (once) return;
    const timer = setInterval(() => void heartbeat().catch(() => log('heartbeat-write-failed')), config.heartbeatMs);
    const stop = () => { clearInterval(timer); state = 'stopped'; void heartbeat(); };
    process.once('SIGINT', stop); process.once('SIGTERM', stop);
    return;
  }

  const { pool, boss } = await createRuntime(config);
  await boss.start();
  await boss.work('retail.collect', { batchSize: 1, localConcurrency: 1 }, async (jobs) => {
    for (const job of jobs) await handleRetailJob(pool, job);
  });
  await boss.work('commodity.import', { batchSize: 1, localConcurrency: 1 }, async (jobs) => {
    for (const job of jobs) await handleCommodityJob(pool, job);
  });
  state = 'ready'; await heartbeat();
  if (config.schedulerEnabled) log('scheduler-no-qualified-sources', { scheduledJobs: 0, reason: 'Aucun connecteur actif ; aucun créneau fictif créé.' });
  let dispatching = false;
  const tick = async () => {
    if (dispatching) return;
    dispatching = true;
    try { const count = await dispatchOutboxBatch(pool, boss); if (count) log('outbox-dispatched', { count }); }
    catch (error) { log('outbox-dispatch-failed', { errorType: error instanceof Error ? error.name : 'UnknownError' }); }
    finally { dispatching = false; }
  };
  if (once) { await tick(); await boss.stop({ graceful: true }); await pool.end(); state = 'stopped'; await heartbeat(); return; }
  const heartbeatTimer = setInterval(() => void heartbeat().catch(() => log('heartbeat-write-failed')), config.heartbeatMs);
  const outboxTimer = setInterval(() => void tick(), config.outboxIntervalMs);
  await tick();
  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true; clearInterval(heartbeatTimer); clearInterval(outboxTimer); state = 'stopping';
    await boss.stop({ graceful: true, timeout: 30_000 }); await pool.end(); state = 'stopped'; await heartbeat();
  };
  process.once('SIGINT', () => void shutdown()); process.once('SIGTERM', () => void shutdown());
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => { log('worker-start-failed', { errorType: error instanceof Error ? error.name : 'UnknownError', reason: error instanceof Error && !error.message.includes('://') ? error.message : 'Consulter la configuration du worker.' }); process.exitCode = 1; });
}
