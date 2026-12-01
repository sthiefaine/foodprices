import { jobIdForDedupeKey } from './schedule';
import { QUEUES, type BossClient, type OutboxEvent, type SqlPool } from './queue';

/** Queue insertion and outbox completion share one PostgreSQL transaction. */
export async function dispatchOutboxBatch(pool: SqlPool, boss: BossClient, limit = 10): Promise<number> {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new Error('Taille de lot invalide.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const claimed = await client.query<OutboxEvent>(
      `SELECT id, type, payload, dedupe_key FROM public.outbox_events
       WHERE dispatched_at IS NULL AND type = ANY($1::text[])
       ORDER BY created_at, id LIMIT $2 FOR UPDATE SKIP LOCKED`,
      [[...QUEUES], limit],
    );
    for (const event of claimed.rows) {
      await boss.send(event.type, event.payload, {
        id: jobIdForDedupeKey(event.dedupe_key),
        db: { executeSql: (text, values) => client.query(text, values) },
      });
      await client.query(
        'UPDATE public.outbox_events SET dispatched_at = now(), attempts = attempts + 1, last_error = NULL WHERE id = $1',
        [event.id],
      );
    }
    await client.query('COMMIT');
    return claimed.rows.length;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally { client.release(); }
}
