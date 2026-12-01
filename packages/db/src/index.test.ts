import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkDatabaseConnection, DatabaseNotConfiguredError, getDatabase, isDatabaseConfigured } from './index';

function unconfigureDatabase() {
  for (const key of ['DATABASE_URL', 'DATABASE_URL_WEB', 'DATABASE_URL_WORKER', 'DATABASE_URL_MIGRATION']) {
    vi.stubEnv(key, undefined);
  }
}

afterEach(() => vi.unstubAllEnvs());

describe('database boundary without configured PostgreSQL', () => {
  it('reports unconfigured without opening a connection or falling back to fixtures', async () => {
    unconfigureDatabase();
    expect(isDatabaseConfigured()).toBe(false);
    expect(await checkDatabaseConnection()).toEqual({ configured: false, reachable: false });
  });

  it('refuses a client with a public-safe error before loading any adapter', async () => {
    unconfigureDatabase();
    await expect(getDatabase('worker')).rejects.toBeInstanceOf(DatabaseNotConfiguredError);
    await expect(getDatabase()).rejects.toMatchObject({ code: 'DATABASE_NOT_CONFIGURED' });
  });

  it('requires the requested role and does not borrow another role URL', () => {
    unconfigureDatabase();
    vi.stubEnv('DATABASE_URL_MIGRATION', 'postgresql://example.invalid/placeholder');
    expect(isDatabaseConfigured('migration')).toBe(true);
    expect(isDatabaseConfigured('web')).toBe(false);
    expect(isDatabaseConfigured('worker')).toBe(false);
  });
});
