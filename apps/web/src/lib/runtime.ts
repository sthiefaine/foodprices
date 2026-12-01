export type DataMode = 'demo' | 'live' | 'unsupported';

/** A requested live mode must never silently fall back to synthetic observations. */
export function getDataMode(environment: { DATA_MODE?: string } = { DATA_MODE: process.env.DATA_MODE }): DataMode {
  const value = environment.DATA_MODE ?? 'demo';
  return value === 'demo' || value === 'live' ? value : 'unsupported';
}

export function isRealDataReady(): false {
  // Repository qualification, authenticated administration and live connectors
  // are separate acceptance gates. Configuring a URL alone does not pass them.
  return false;
}
