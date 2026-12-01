import { getRetailerAdapter, commoditySourceRegistry, type SalesContext } from '@foodprices/connectors';
import type { WorkerConfig } from './config';
import type { BossClient, QueueJob, SqlPool } from './queue';
import { classifyRetailSlot } from './schedule';

export function log(event: string, fields: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ timestamp: new Date().toISOString(), service: 'foodprices-worker', event, ...fields }));
}

/** Dependencies are loaded only for configured runtime, never for --dry-run. */
export async function createRuntime(config: WorkerConfig): Promise<{ pool: SqlPool; boss: BossClient }> {
  if (!config.databaseUrl) throw new Error('Worker PostgreSQL non configuré.');
  const pgModuleName = 'pg';
  const bossModuleName = 'pg-boss';
  const pgModule = await import(pgModuleName) as { Pool: new (options: object) => SqlPool };
  const bossModule = await import(bossModuleName) as { PgBoss: new (options: object) => BossClient };
  const pool = new pgModule.Pool({ connectionString: config.databaseUrl, max: 3, connectionTimeoutMillis: 10_000, application_name: 'foodprices-worker-outbox' });
  const boss = new bossModule.PgBoss({
    connectionString: config.databaseUrl, schema: config.queueSchema, migrate: false, createSchema: false,
    max: 4, application_name: 'foodprices-worker-queue',
  });
  boss.on('error', (error) => log('queue-error', { errorType: error.name }));
  return { pool, boss };
}

interface ContextRow {
  id: string; store_id: string; channel: string; retailer_id: string; source_url: string | null;
  status: string; source_catalogue_id: string | null; preparation_site_id: string | null;
}
const channels: Record<string, SalesContext['channel']> = {
  DRIVE: 'drive', PEDESTRIAN_PICKUP: 'retrait-pieton', STORE_PICKUP: 'retrait-magasin', DELIVERY: 'delivery', SHELF: 'shelf',
};
async function failRun(pool: SqlPool, runId: string, status: 'FAILED' | 'MISSED'): Promise<void> {
  await pool.query('UPDATE public.collection_runs SET status = $2, finished_at = now(), successful_offers = 0 WHERE id = $1 AND status IN (\'PENDING\', \'RUNNING\')', [runId, status]);
}

export async function handleRetailJob(pool: SqlPool, job: QueueJob, now = new Date()): Promise<void> {
  const runId = typeof job.data.runId === 'string' ? job.data.runId : null;
  const contextId = typeof job.data.salesContextId === 'string' ? job.data.salesContextId : null;
  if (!runId || !contextId) throw new Error('Payload retail.collect invalide.');
  const run = await pool.query<{ scheduled_at: Date | string; sales_context_id: string; status: string }>('SELECT scheduled_at, sales_context_id, status FROM public.collection_runs WHERE id = $1', [runId]);
  const existing = run.rows[0];
  if (!existing || existing.sales_context_id !== contextId) throw new Error('Exécution ou contexte introuvable.');
  if (['COMPLETED', 'FAILED', 'MISSED'].includes(existing.status)) { log('run-already-final', { runId }); return; }
  if (classifyRetailSlot(new Date(existing.scheduled_at), now) === 'missed') {
    await failRun(pool, runId, 'MISSED');
    log('retail-slot-missed', { runId, salesContextId: contextId }); return;
  }
  const contexts = await pool.query<ContextRow>(
    `SELECT c.*, s.retailer_id, s.source_url FROM public.sales_contexts c
     JOIN public.stores s ON s.id = c.store_id WHERE c.id = $1`, [contextId],
  );
  const row = contexts.rows[0];
  if (!row || row.status !== 'QUALIFIED' || !channels[row.channel]) {
    await failRun(pool, runId, 'FAILED'); log('retail-context-not-qualified', { runId, salesContextId: contextId }); return;
  }
  const context: SalesContext = {
    id: row.id, storeId: row.store_id, retailerId: row.retailer_id, channel: channels[row.channel]!,
    sourceUrl: row.source_url || '', catalogueId: row.source_catalogue_id ?? undefined, supplierId: row.preparation_site_id ?? undefined,
  };
  const qualification = await getRetailerAdapter(row.retailer_id).qualify(context);
  if (qualification.status !== 'qualified' || !qualification.contextVerified || !qualification.accessConditionsChecked) {
    await failRun(pool, runId, 'FAILED'); log('retail-source-not-qualified', { runId, salesContextId: contextId }); return;
  }
  // Activating a source also requires a reviewed parser, proof storage and observation writer.
  // Refuse rather than completing a task which produced no trusted observation.
  throw new Error('Connecteur qualifié sans pipeline de persistance implémenté ; collecte refusée.');
}

export async function handleCommodityJob(_pool: SqlPool, job: QueueJob): Promise<void> {
  const sourceId = job.data.sourceId;
  const definition = commoditySourceRegistry.find((source) => source.id === sourceId);
  if (!definition) throw new Error('Source matière inconnue.');
  // Documentation discovery is deliberately distinct from an operational adapter.
  log('commodity-source-not-qualified', { sourceId: definition.id, status: definition.status });
  throw new Error('Import matière refusé : série, accès, unités et parseur non qualifiés.');
}
