import { describe, expect, it, vi } from 'vitest';
import { readWorkerConfig } from './config';
import { collectionRunKey, classifyRetailSlot, jobIdForDedupeKey, localCollectionDate } from './schedule';
import { dispatchOutboxBatch } from './outbox';
import { handleRetailJob } from './runtime';
import type { BossClient, SqlPool } from './queue';

describe('configuration fermée par défaut', () => {
  it('ne requiert aucun secret tant que la collecte est désactivée', () => {
    expect(readWorkerConfig({})).toMatchObject({ collectionEnabled: false, schedulerEnabled: false, databaseUrl: undefined });
  });
  it('refuse un flag ambigu et une planification sans collecte', () => {
    expect(() => readWorkerConfig({ COLLECTION_ENABLED: 'yes' })).toThrow();
    expect(() => readWorkerConfig({ SCHEDULER_ENABLED: 'true' })).toThrow();
  });
  it('exige une DB pour activer la collecte', () => {
    expect(() => readWorkerConfig({ COLLECTION_ENABLED: 'true' })).toThrow('DATABASE_URL_WORKER');
  });
});

describe('créneaux Europe/Paris et déduplication', () => {
  it('distingue jour local et jour UTC', () => {
    expect(localCollectionDate(new Date('2026-11-30T23:30:00Z'))).toBe('2026-12-01');
  });
  it('garde la même clé durant le changement d’heure', () => {
    const early = new Date('2026-10-25T00:30:00Z');
    const late = new Date('2026-10-25T01:30:00Z');
    expect(collectionRunKey('carrefour', 'lattes', early)).toBe(collectionRunKey('carrefour', 'lattes', late));
  });
  it('marque un jour manqué sans dater un prix actuel du passé', () => {
    expect(classifyRetailSlot(new Date('2026-11-29T07:00:00Z'), new Date('2026-11-30T07:00:00Z'))).toBe('missed');
    expect(() => classifyRetailSlot(new Date('2026-12-01T07:00:00Z'), new Date('2026-11-30T07:00:00Z'))).toThrow();
  });
  it('produit un identifiant stable sans collision évidente de concaténation', () => {
    expect(jobIdForDedupeKey('a')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(jobIdForDedupeKey('a')).toBe(jobIdForDedupeKey('a'));
    expect(jobIdForDedupeKey('a')).not.toBe(jobIdForDedupeKey('b'));
    expect(collectionRunKey('a:b', 'c', new Date('2026-11-30T12:00:00Z'))).not.toBe(collectionRunKey('a', 'b:c', new Date('2026-11-30T12:00:00Z')));
  });
});

describe('outbox transactionnelle', () => {
  function setup(fails = false) {
    const statements: string[] = [];
    const release = vi.fn();
    const query = vi.fn(async (sql: string) => {
      statements.push(sql);
      return { rows: sql.includes('SELECT id, type') ? [{ id: 'event-1', type: 'retail.collect', payload: { runId: 'run-1' }, dedupe_key: 'retail:lattes:2026-11-30' }] : [] };
    });
    const pool = { connect: async () => ({ query, release }) } as unknown as SqlPool;
    const boss = { send: vi.fn(async (_name, _data, options) => {
      if (fails) throw new Error('temporary failure');
      await options.db.executeSql('INSERT INTO queue_jobs VALUES ($1)', [options.id]);
      return options.id;
    }) } as unknown as BossClient;
    return { pool, boss, statements, release };
  }
  it('envoie et marque l’outbox dans la même transaction SQL', async () => {
    const { pool, boss, statements, release } = setup();
    expect(await dispatchOutboxBatch(pool, boss)).toBe(1);
    expect(statements[0]).toBe('BEGIN');
    expect(statements.some((sql) => sql.includes('FOR UPDATE SKIP LOCKED'))).toBe(true);
    expect(statements.findIndex((sql) => sql.startsWith('INSERT INTO queue_jobs'))).toBeLessThan(statements.findIndex((sql) => sql.startsWith('UPDATE public.outbox_events')));
    expect(statements.at(-1)).toBe('COMMIT');
    expect(release).toHaveBeenCalledOnce();
  });
  it('annule le marquage si l’envoi échoue', async () => {
    const { pool, boss, statements, release } = setup(true);
    await expect(dispatchOutboxBatch(pool, boss)).rejects.toThrow('temporary failure');
    expect(statements.at(-1)).toBe('ROLLBACK');
    expect(statements.some((sql) => sql.startsWith('UPDATE public.outbox_events'))).toBe(false);
    expect(release).toHaveBeenCalledOnce();
  });
});

describe('handler marchand sans données fictives', () => {
  it('ne rejoue pas une exécution finalisée', async () => {
    const query = vi.fn(async () => ({ rows: [{ scheduled_at: '2026-11-30T07:00:00Z', sales_context_id: 'context-1', status: 'COMPLETED' }] }));
    await handleRetailJob({ query } as unknown as SqlPool, { id: 'job-1', data: { runId: 'run-1', salesContextId: 'context-1' } }, new Date('2026-11-30T08:00:00Z'));
    expect(query).toHaveBeenCalledOnce();
  });
  it('ne récupère aucun prix lorsque le créneau est passé', async () => {
    const query = vi.fn(async (sql: string) => ({ rows: sql.startsWith('SELECT scheduled_at') ? [{ scheduled_at: '2026-11-29T07:00:00Z', sales_context_id: 'context-1', status: 'PENDING' }] : [] }));
    await handleRetailJob({ query } as unknown as SqlPool, { id: 'job-1', data: { runId: 'run-1', salesContextId: 'context-1' } }, new Date('2026-11-30T08:00:00Z'));
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining('UPDATE public.collection_runs'), ['run-1', 'MISSED']);
    expect(query.mock.calls.some(([sql]) => sql.includes('INSERT'))).toBe(false);
  });
});
