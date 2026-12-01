export const QUEUES = ['retail.collect', 'commodity.import'] as const;
export type QueueName = typeof QUEUES[number];
export interface SqlResult<T = Record<string, unknown>> { rows: T[]; rowCount?: number | null }
export interface SqlClient {
  query<T = Record<string, unknown>>(text: string, values?: unknown[]): Promise<SqlResult<T>>;
  release(): void;
}
export interface SqlPool {
  connect(): Promise<SqlClient>;
  query<T = Record<string, unknown>>(text: string, values?: unknown[]): Promise<SqlResult<T>>;
  end(): Promise<void>;
}
export interface QueueDatabase {
  executeSql(text: string, values: unknown[]): Promise<SqlResult>;
}
export interface QueueJob { id: string; data: Record<string, unknown> }
export interface BossClient {
  start(): Promise<unknown>;
  stop(options?: { graceful?: boolean; timeout?: number }): Promise<unknown>;
  createQueue(name: string, options?: Record<string, unknown>): Promise<unknown>;
  send(name: string, data: object, options: { id: string; db: QueueDatabase }): Promise<string | null>;
  work(name: string, options: { batchSize: number; localConcurrency: number }, handler: (jobs: QueueJob[]) => Promise<void>): Promise<unknown>;
  on(event: string, handler: (error: Error) => void): unknown;
}
export interface OutboxEvent {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  dedupe_key: string;
}
