import { afterEach, describe, expect, it, vi } from 'vitest';
import { products, stores, observations } from '@foodprices/data';
import {
  ApiError, apiGet, apiSuccess, assertDemoMode, cityParam, comparisonData, csvParam,
  dateRange, observationDto, paginate, productDto, query, readonlyMutation, requireProduct,
} from './api';
import { getDataMode } from './runtime';

afterEach(() => { vi.unstubAllEnvs(); });
const params = (value: string) => new URLSearchParams(value);

describe('API input boundaries', () => {
  it('rejects unknown and repeated query parameters', () => {
    expect(() => query(new Request('https://foodprices.invalid/api?secret=x'), ['city'])).toThrow(ApiError);
    expect(() => query(new Request('https://foodprices.invalid/api?city=paris&city=lyon'), ['city'])).toThrow(ApiError);
  });
  it('accepts only the five configured zones', () => {
    expect(cityParam(params('city=montpellier'))).toBe('montpellier');
    expect(() => cityParam(params('city=marseille'))).toThrow(ApiError);
  });
  it('bounds page size and disallows fractional or negative pages', () => {
    expect(() => paginate(products, params('limit=201'))).toThrow(ApiError);
    expect(() => paginate(products, params('page=-1'))).toThrow(ApiError);
    expect(() => paginate(products, params('page=1.5'))).toThrow(ApiError);
    const second = paginate(products, params('page=2&limit=10'));
    expect(second.items).toEqual(products.slice(10, 20));
    expect(second.pagination).toMatchObject({ total: 108, hasNextPage: true });
  });
  it('validates real calendar dates and bounds one-sided historical requests', () => {
    expect(() => dateRange(params('from=2026-02-30&to=2026-03-01'))).toThrow(ApiError);
    expect(() => dateRange(params('from=2025-01-01'))).toThrow(ApiError);
    expect(() => dateRange(params('from=2026-11-30&to=2026-01-01'))).toThrow(ApiError);
    const range = dateRange(params('from=2026-06-01&to=2026-11-30'));
    expect(range.contains('2026-11-30T08:00:00.000Z')).toBe(true);
    expect(range.contains('2026-12-01')).toBe(false);
  });
  it('bounds selections and rejects duplicates or path-like identifiers', () => {
    expect(() => csvParam(params('contexts=one,one'), 'contexts', 15)).toThrow(ApiError);
    expect(() => csvParam(params('contexts=one,two,three'), 'contexts', 2)).toThrow(ApiError);
    expect(() => requireProduct('../private')).toThrow(ApiError);
    expect(() => requireProduct('a'.repeat(129))).toThrow(ApiError);
  });
});

describe('honest demo and authorization gates', () => {
  it('defaults to real public reads without silently accepting unknown modes', () => {
    expect(getDataMode({})).toBe('real');
    expect(getDataMode({ DATA_MODE: 'real' })).toBe('real');
    expect(getDataMode({ DATA_MODE: 'live' })).toBe('live');
    expect(getDataMode({ DATA_MODE: 'LIVE' })).toBe('unsupported');
  });
  it('serves explicitly labeled, cacheable demonstration data', async () => {
    vi.stubEnv('DATA_MODE', 'demo');
    const response = await apiGet(id => apiSuccess({ count: 108 }, id));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=60');
    expect(body).toMatchObject({ isDemo: true, meta: { isDemo: true, qualifiedStoreCount: 0, liveSourceCount: 0 } });
    expect(body.meta.requestId).toBe(response.headers.get('X-Request-ID'));
  });
  it.each(['real', 'live', undefined])('refuses synthetic data before the handler executes in mode %s', async mode => {
    vi.stubEnv('DATA_MODE', mode);
    const handler = vi.fn(id => apiSuccess({ prices: observations }, id));
    const response = await apiGet(handler);
    expect(response.status).toBe(503);
    expect(handler).not.toHaveBeenCalled();
    expect(await response.json()).toMatchObject({ error: { code: 'LIVE_DATA_NOT_READY' } });
  });
  it('fails closed for invalid deployment modes and administrative writes', async () => {
    vi.stubEnv('DATA_MODE', 'not-a-mode');
    expect(assertDemoMode).toThrow(ApiError);
    vi.stubEnv('GOOGLE_CLIENT_ID', 'configured-is-not-authenticated');
    const response = readonlyMutation();
    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.json()).toMatchObject({ error: { code: 'AUTH_NOT_CONFIGURED' } });
  });
  it('does not expose unexpected exception details or stack traces', async () => {
    vi.stubEnv('DATA_MODE', 'demo');
    const response = await apiGet(() => { throw new Error('sensitive-database-connection-string'); });
    const payload = await response.text();
    expect(response.status).toBe(500);
    expect(payload).not.toContain('sensitive-database');
    expect(payload).not.toContain('stack');
  });
});

describe('DTO and comparison integrity', () => {
  it('keeps net quantity distinct from the drained comparison denominator', () => {
    const sample = { ...observations[0]!, priceMinor: 200, regularPriceMinor: 200,
      availability: 'available' as const, technicalStatus: 'success' as const,
      packQuantity: 400, packUnit: 'g' as const, quantityBasis: 'DRAINED' as const, drainedQuantity: 200 };
    const dto = observationDto(sample);
    expect(dto.quantity).toEqual({ value: '400', unit: 'g', basis: 'NET', drainedValue: '200' });
    expect(dto.normalizedPrice).toEqual({ value: '10', unit: 'EUR/kg', basis: 'DRAINED' });
    expect(dto.payableMinor).toBe(200);
    expect(dto.isDemo).toBe(true);
  });
  it('does not create a price zero or resurrect an old price for missing offers', () => {
    const missing = observations.find(item => item.priceMinor === null)!;
    const dto = observationDto(missing);
    expect(dto.payableMinor).toBeNull();
    expect(dto.normalizedPrice).toBeNull();
  });
  it('exports no EAN or certified ingredient declaration from the candidate catalogue', () => {
    const dto = productDto(products[0]!);
    expect(dto.ingredients.status).toBe('unverified-demonstration');
    expect(dto.quantity.value).toBeTypeOf('string');
    expect(dto).not.toHaveProperty('ean');
    expect(dto).not.toHaveProperty('gtin');
  });
  it('compares exactly the same common national references and leaves absences visible', () => {
    const contexts = stores.filter(store => store.cityId === 'montpellier' && store.phase === 'core').map(store => store.id);
    const references = products.filter(product => product.pilot && !product.mdd).map(product => product.id);
    const result = comparisonData(contexts, references);
    expect(result.requestedReferences).toBe(20);
    expect(result.commonReferences + result.excluded.length).toBe(20);
    expect(result.contexts).toHaveLength(2);
    expect(new Set(result.commonProductIds).size).toBe(result.commonReferences);
    expect(result.priceRegime).toBe('regular-explicitly-provided');
  });
  it('rejects MDD equivalence and duplicate contexts as strict identity comparisons', () => {
    const contexts = stores.slice(0, 2).map(store => store.id);
    const mdd = products.find(product => product.mdd)!;
    expect(() => comparisonData(contexts, [mdd.id])).toThrow(ApiError);
    expect(() => comparisonData([contexts[0]!, contexts[0]!], [products[0]!.id])).toThrow(ApiError);
  });
});
