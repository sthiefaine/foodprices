import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy, config } from '../proxy';
import { GET as ready } from '../app/health/ready/route';
import { getDataMode, isRealDataReady } from './runtime';

afterEach(() => vi.unstubAllEnvs());

describe('public website runtime isolation', () => {
  it.each([undefined, 'real', 'live', 'demo'])('keeps the public website ready in %s without asserting collection readiness', async mode => {
    vi.stubEnv('DATA_MODE', mode);
    expect(getDataMode()).toBe(mode ?? 'real');
    const response = ready();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toMatchObject({ status: 'ready', isDemo: mode === 'demo', collectionEnabled: false, qualifiedStores: 0 });
    expect(isRealDataReady()).toBe(false);
  });

  it('fails health closed for an unsupported mode', async () => {
    vi.stubEnv('DATA_MODE', 'typo');
    const response = ready();
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: 'not-ready', code: 'INVALID_DATA_MODE' });
  });

  it.each(['/produits', '/produits/ancien-produit', '/comparer', '/matieres-premieres', '/matieres-premieres/cacao', '/admin'])('redirects legacy HTML %s before rendering synthetic content', path => {
    vi.stubEnv('DATA_MODE', 'real');
    const response = proxy(new NextRequest(`https://foodprices.test${path}?ville=lille&enseigne=fixture&q=fixture`));
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://foodprices.test/explorer?ville=lille');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it.each([undefined, 'live', 'typo'])('does not open fixture pages when mode is %s', mode => {
    vi.stubEnv('DATA_MODE', mode);
    const response = proxy(new NextRequest('https://foodprices.test/produits?ville=paris'));
    expect(response.status).toBe(307);
  });

  it('does not forward untrusted city URLs and allows explicit demo pages', () => {
    vi.stubEnv('DATA_MODE', 'real');
    expect(proxy(new NextRequest('https://foodprices.test/admin?ville=https://evil.test')).headers.get('location')).toBe('https://foodprices.test/explorer');
    vi.stubEnv('DATA_MODE', 'demo');
    const response = proxy(new NextRequest('https://foodprices.test/produits?ville=lille'));
    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  it('limits the proxy to legacy pages, leaving public data, reference, assets and health routes intact', () => {
    expect(config.matcher).toEqual(['/produits/:path*', '/comparer/:path*', '/matieres-premieres/:path*', '/admin/:path*']);
  });
});
