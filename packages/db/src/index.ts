import type { PrismaClient } from './generated/prisma/client.js';

export type DatabaseRole = 'web' | 'worker' | 'migration';

export class DatabaseNotConfiguredError extends Error {
  readonly code = 'DATABASE_NOT_CONFIGURED';

  constructor() {
    super('La connexion PostgreSQL de ce service n’est pas configurée.');
    this.name = 'DatabaseNotConfiguredError';
  }
}

interface ClientEntry { client: Promise<PrismaClient> }
const globalDatabase = globalThis as typeof globalThis & {
  __foodpricesDatabaseClients?: Map<string, ClientEntry>;
};

function connectionString(role: DatabaseRole): string | undefined {
  const roleKey = `DATABASE_URL_${role.toUpperCase()}`;
  const value = process.env[roleKey] ?? process.env.DATABASE_URL;
  return value?.trim() || undefined;
}

export function isDatabaseConfigured(role: DatabaseRole = 'web'): boolean {
  return Boolean(connectionString(role));
}

/**
 * No connection or generated-client import happens when this module is loaded.
 * Separate role-specific pools prevent the web from borrowing migration rights.
 */
export async function getDatabase(role: DatabaseRole = 'web'): Promise<PrismaClient> {
  const url = connectionString(role);
  if (!url) throw new DatabaseNotConfiguredError();

  const clients = (globalDatabase.__foodpricesDatabaseClients ??= new Map());
  const key = `${role}:${url}`;
  let entry = clients.get(key);
  if (!entry) {
    const client = Promise.all([import('./generated/prisma/client.js'), import('@prisma/adapter-pg')])
      .then(([{ PrismaClient }, { PrismaPg }]) => {
        const adapter = new PrismaPg({
          connectionString: url,
          max: role === 'migration' ? 1 : 4,
          connectionTimeoutMillis: 5_000,
          idleTimeoutMillis: 30_000,
        });
        return new PrismaClient({ adapter, log: ['error'] });
      })
      .catch((error: unknown) => {
        clients.delete(key);
        throw error;
      });
    entry = { client };
    clients.set(key, entry);
  }
  return entry.client;
}

/** Health payload intentionally omits host names, credentials and raw SQL errors. */
export async function checkDatabaseConnection(role: DatabaseRole = 'web'): Promise<{
  configured: boolean;
  reachable: boolean;
}> {
  if (!isDatabaseConfigured(role)) return { configured: false, reachable: false };
  try {
    const database = await getDatabase(role);
    await database.$queryRaw`SELECT 1`;
    return { configured: true, reachable: true };
  } catch {
    return { configured: true, reachable: false };
  }
}

/** Call at process shutdown or in tests, never after every HTTP request. */
export async function closeDatabaseConnections(): Promise<void> {
  const clients = globalDatabase.__foodpricesDatabaseClients;
  if (!clients) return;
  const entries = [...clients.values()];
  clients.clear();
  await Promise.allSettled(entries.map(async ({ client }) => (await client).$disconnect()));
}
