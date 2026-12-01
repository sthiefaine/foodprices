export type DataMode = 'demo' | 'real' | 'live' | 'unsupported';

/** Public OFF/Open Prices reads are the default. Demo fixtures require explicit opt-in. */
export function getDataMode(environment: { DATA_MODE?: string } = { DATA_MODE: process.env.DATA_MODE }): DataMode {
  const value = environment.DATA_MODE ?? 'real';
  return value === 'demo' || value === 'real' || value === 'live' ? value : 'unsupported';
}

export function isRealDataReady(): false {
  // Repository qualification, authenticated administration and live connectors
  // are separate acceptance gates. Configuring a URL alone does not pass them.
  return false;
}
