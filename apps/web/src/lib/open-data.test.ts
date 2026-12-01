import { afterEach, describe, expect, it, vi } from 'vitest';
import { createOpenDataClient } from './open-data';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const CODE = '8426796470179';
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
const offProduct = (code = CODE) => ({ code, product_name: 'Produit contributif', brands: 'Une marque', quantity: '225 g', image_front_small_url: 'https://images.openfoodfacts.org/images/products/842/679/647/0179/front_fr.1.200.jpg', ingredients_text: 'Déclaration contributive', last_modified_t: 1796071156 });
const price = (id = 368035) => ({
  id, type: 'PRODUCT', product_code: CODE, location_id: 8049, proof_id: 147338, price: 4.49, currency: 'EUR', date: '2026-11-24', price_per: null, price_is_discounted: false, duplicate_of: null,
  product: { ...offProduct(), source: 'off', image_front_small_url: undefined, image_url: null, product_quantity: 225, product_quantity_unit: 'g' },
  location: { id: 8049, type: 'OSM', osm_name: 'Auchan', osm_tag_key: 'shop', osm_tag_value: 'supermarket', osm_address_city: 'Montpellier', osm_address_country_code: 'FR', osm_lat: 43.6117886, osm_lon: 3.8399111 },
  proof: { id: 147338, location_id: 8049, type: 'RECEIPT', date: '2026-11-24', currency: 'EUR', draft: false },
});
const transport = (handler: (url: URL, init?: RequestInit) => Response | Promise<Response>) => vi.fn((input: RequestInfo | URL, init?: RequestInit) => Promise.resolve(handler(new URL(String(input)), init))) as unknown as ReturnType<typeof vi.fn> & typeof fetch;

afterEach(() => { vi.useRealTimers(); });

describe('public product provenance and lookup', () => {
  it('uses the verified OFF v3 endpoint, explicit User-Agent, safe request policy and requested identity', async () => {
    const fetchImpl = transport((url, init) => {
      expect(url.origin).toBe('https://world.openfoodfacts.org');
      expect(url.pathname).toBe(`/api/v3/product/${CODE}`);
      expect(url.searchParams.get('fields')).toContain('ingredients_text');
      expect(init).toMatchObject({ method: 'GET', redirect: 'error', cache: 'no-store', credentials: 'omit' });
      expect(new Headers(init?.headers).get('user-agent')).toContain('foodprices/');
      return json({ status: 'success', product: offProduct() });
    });
    const result = await createOpenDataClient({ fetchImpl, now: () => NOW }).getPublicProduct(CODE);
    expect(result).toMatchObject({ status: 'ok', source: 'openfoodfacts', hasMore: false });
    expect(result.items[0]).toMatchObject({ code: CODE, quantityLabel: '225 g', metadataSource: 'openfoodfacts', sourceUrl: `https://world.openfoodfacts.org/product/${CODE}` });
  });

  it('keeps absent fields absent and rejects image URLs outside the exact official image host', async () => {
    const fetchImpl = transport(() => json({ product: { code: CODE, product_name: 'Sans champs facultatifs', image_front_small_url: 'https://images.openfoodfacts.org.attacker.invalid/a.jpg' } }));
    const result = await createOpenDataClient({ fetchImpl, now: () => NOW }).getPublicProduct(CODE);
    expect(result.items[0]).toMatchObject({ quantityLabel: null, imageUrl: null, ingredientsText: null, updatedAt: null });
  });

  it('distinguishes a missing product from a bad upstream identity and makes no lookup for path-like codes', async () => {
    const fetchImpl = transport((url) => url.pathname.endsWith(CODE) ? json({}, 404) : json({ product: offProduct(CODE) }));
    const client = createOpenDataClient({ fetchImpl, now: () => NOW });
    expect(await client.getPublicProduct(CODE)).toMatchObject({ status: 'ok', items: [] });
    expect(await client.getPublicProduct('3017620422003')).toMatchObject({ status: 'unavailable', items: [] });
    expect(await client.getPublicProduct('../../private')).toMatchObject({ status: 'ok', items: [] });
    expect(await client.getPublicProduct('123456789')).toMatchObject({ status: 'ok', items: [] });
    expect(await client.getPublicProduct('12345678901')).toMatchObject({ status: 'ok', items: [] });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('searches once with explicit parameters, accepts sparse index hits and does not enrich each card', async () => {
    const fetchImpl = transport((url) => {
      expect(url.origin).toBe('https://search.openfoodfacts.org');
      expect(url.searchParams.get('q')).toBe('flocons avoine');
      expect(url.searchParams.get('page_size')).toBe('12');
      return json({ hits: [{ code: '3701969702857', product_name: 'Flocon avoine', brands: ['xx:greenweez'], images: { selected: {} } }], page_count: 6, timed_out: false });
    });
    const result = await createOpenDataClient({ fetchImpl, now: () => NOW }).searchPublicProducts('flocons avoine');
    expect(result.items[0]).toMatchObject({ name: 'Flocon avoine', brands: 'greenweez', imageUrl: null, quantityLabel: null });
    expect(result.hasMore).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('labels the Open Prices catalogue fallback instead of substituting synthetic products', async () => {
    const fetchImpl = transport((url) => url.hostname.startsWith('search.') ? json({}, 503) : json({ items: [{ ...offProduct(), source: 'off' }], pages: 1 }));
    const result = await createOpenDataClient({ fetchImpl, now: () => NOW }).searchPublicProducts('avoine');
    expect(result).toMatchObject({ status: 'ok', source: 'openprices' });
    expect(result.items[0]).toMatchObject({ metadataSource: 'openprices', updatedAt: null });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('requests the native search image URL field and preserves the verified URL supplied by the index', async () => {
    const url = 'https://images.openfoodfacts.org/images/products/101/663/782/6059/front_en.3.400.jpg';
    const fetchImpl = transport((request) => {
      expect(request.searchParams.get('fields')?.split(',')).toContain('image_url');
      return json({ hits: [{ code: '1016637826059', product_name: 'Flocons avoine', image_url: url }], page_count: 1, timed_out: false });
    });
    const result = await createOpenDataClient({ fetchImpl, now: () => NOW }).searchPublicProducts('flocons avoine');
    expect(result.items[0]?.imageUrl).toBe(url);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe('observations keep price, place and observed basis together', () => {
  it('queries the actual geographic endpoint and refuses deriving old €/kg from current OFF quantity', async () => {
    const fetchImpl = transport((url) => {
      expect(url.pathname).toBe('/api/v1/prices');
      expect(url.searchParams.get('lat')).toBe('43.6108');
      expect(url.searchParams.get('radius_km')).toBe('20');
      expect(url.searchParams.get('size')).toBe('12');
      expect(url.searchParams.get('product_code')).toBe(CODE);
      return json({ items: [{ ...price(), product: { ...price().product, quantity: '1 kg', product_quantity: 1000 } }], pages: 2 });
    });
    const result = await createOpenDataClient({ fetchImpl, now: () => NOW }).getObservedPrices(CODE, 'montpellier');
    expect(result.items[0]).toMatchObject({ priceMinor: 449, pricePer: 'unknown', date: '2026-11-24', location: { city: 'Montpellier' } });
    expect(result.items[0]).not.toHaveProperty('unitPrice');
    expect(result.items[0]).not.toHaveProperty('quantity');
    expect(result.hasMore).toBe(true);
  });

  it('uses only explicitly declared price bases and removes duplicate records', async () => {
    const first = { ...price(1), price_per: 'KILOGRAM' }, second = { ...price(2), price_per: 'LITER' }, third = { ...price(3), price_per: 'UNIT' };
    const fetchImpl = transport(() => json({ items: [first, second, third, first], pages: 1 }));
    const result = await createOpenDataClient({ fetchImpl, now: () => NOW }).getLocalPrices('montpellier');
    expect(result.items.map((row) => row.price.pricePer)).toEqual(['kg', 'L', 'pack']);
    expect(result.rejectedCount).toBe(1);
  });

  it('rejects invalid date/currency/amount, future observations, wrong identities, fuel stations and out-of-area locations', async () => {
    const valid = price();
    const invalid = [
      { ...price(1), date: null },
      { ...price(2), date: '2026-02-30' },
      { ...price(3), date: '2026-12-02' },
      { ...price(4), currency: 'USD' },
      { ...price(5), price: 0 },
      { ...price(6), price: NaN },
      { ...price(7), product: { ...price().product, code: '3017620422003' } },
      { ...price(8), location: { ...price().location, osm_tag_key: 'amenity', osm_tag_value: 'fuel' } },
      { ...price(9), location: { ...price().location, osm_lat: 48.8566, osm_lon: 2.3522 } },
      { ...price(10), location: { ...price().location, osm_address_country_code: 'BE' } },
      { ...price(11), location: { ...price().location, osm_lat: null } },
    ];
    const fetchImpl = transport(() => json({ items: [valid, ...invalid], pages: 1 }));
    const result = await createOpenDataClient({ fetchImpl, now: () => NOW }).getLocalPrices('montpellier');
    expect(result.items.map((row) => row.price.id)).toEqual([valid.id]);
    expect(result.rejectedCount).toBe(invalid.length);
  });

  it('rejects draft, mismatched and stale proof associations', async () => {
    const invalid = [
      { ...price(1), proof: { ...price().proof, draft: true } },
      { ...price(2), proof: { ...price().proof, location_id: 9999 } },
      { ...price(3), proof: { ...price().proof, id: 9999 } },
      { ...price(4), proof: { ...price().proof, date: '2026-11-23' } },
      { ...price(5), duplicate_of: 368035 },
    ];
    const fetchImpl = transport(() => json({ items: invalid, pages: 1 }));
    expect(await createOpenDataClient({ fetchImpl, now: () => NOW }).getLocalPrices('montpellier')).toMatchObject({ status: 'ok', items: [], rejectedCount: 5 });
  });

  it('uses the French calendar boundary near midnight', async () => {
    const now = Date.parse('2026-11-30T23:30:00Z');
    const today = { ...price(), date: '2026-12-01', proof: { ...price().proof, date: '2026-12-01' } };
    const fetchImpl = transport((url) => { expect(url.searchParams.get('date__lte')).toBe('2026-12-01'); return json({ items: [today], pages: 1 }); });
    const result = await createOpenDataClient({ fetchImpl, now: () => now }).getLocalPrices('montpellier');
    expect(result.items).toHaveLength(1);
  });

  it('rejects a location object whose identity differs even when coordinates and proof look consistent', async () => {
    const mismatch = { ...price(), location: { ...price().location, id: 9999 } };
    const fetchImpl = transport(() => json({ items: [mismatch], pages: 1 }));
    expect(await createOpenDataClient({ fetchImpl, now: () => NOW }).getLocalPrices('montpellier')).toMatchObject({ status: 'ok', items: [], rejectedCount: 1 });
  });

  it('rejects nearly antipodal locations without a floating-point NaN bypassing the radius', async () => {
    const antipodal = { ...price(), location: { ...price().location, osm_lat: -43.610800991699996, osm_lon: -176.1233 } };
    const fetchImpl = transport(() => json({ items: [antipodal], pages: 1 }));
    expect(await createOpenDataClient({ fetchImpl, now: () => NOW }).getLocalPrices('montpellier')).toMatchObject({ status: 'ok', items: [], rejectedCount: 1 });
  });
});

describe('bounded public transport and caching', () => {
  it('distinguishes no records from an unavailable provider and never falls back to demo prices', async () => {
    const empty = createOpenDataClient({ fetchImpl: transport(() => json({ items: [], pages: 1 })), now: () => NOW });
    const failed = createOpenDataClient({ fetchImpl: transport(() => json({}, 503)), now: () => NOW });
    expect(await empty.getLocalPrices('montpellier')).toMatchObject({ status: 'ok', items: [] });
    expect(await failed.getLocalPrices('montpellier')).toMatchObject({ status: 'unavailable', items: [] });
  });

  it('deduplicates in-flight requests and protects cached data from caller mutation', async () => {
    let resolve!: (value: Response) => void;
    const fetchImpl = transport(() => new Promise<Response>((done) => { resolve = done; }));
    const client = createOpenDataClient({ fetchImpl, now: () => NOW });
    const first = client.getPublicProduct(CODE), second = client.getPublicProduct(CODE);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    resolve(json({ product: offProduct() }));
    const [a, b] = await Promise.all([first, second]);
    a.items[0]!.name = 'Mutated';
    expect(b.items[0]!.name).toBe('Produit contributif');
    expect((await client.getPublicProduct(CODE)).items[0]!.name).toBe('Produit contributif');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('bounds cache entries and enforces a shared conservative product-read quota', async () => {
    const fetchImpl = transport((url) => json({ product: offProduct(url.pathname.split('/').at(-1)!) }));
    const client = createOpenDataClient({ fetchImpl, now: () => NOW, maxCacheEntries: 2 });
    for (let index = 0; index < 10; index++) await client.getPublicProduct(String(3017620422000 + index));
    expect(await client.getPublicProduct('3017620422010')).toMatchObject({ status: 'rate-limited', items: [] });
    expect(fetchImpl).toHaveBeenCalledTimes(10);
    // The first entry was evicted; retrying it is rate-limited rather than served from an unbounded cache.
    expect((await client.getPublicProduct('3017620422000')).status).toBe('rate-limited');
  });

  it('honors provider cooldown across different query keys', async () => {
    const fetchImpl = transport(() => json({}, 429, { 'retry-after': '120' }));
    const client = createOpenDataClient({ fetchImpl, now: () => NOW });
    expect(await client.getPublicProduct(CODE)).toMatchObject({ status: 'rate-limited', retryAfterSeconds: 120 });
    expect((await client.getPublicProduct('3017620422003')).status).toBe('rate-limited');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('refuses redirects, HTML and oversized responses', async () => {
    for (const response of [new Response('', { status: 302 }), new Response('<html>bad</html>', { headers: { 'content-type': 'text/html' } }), json({}, 200, { 'content-length': '2000000' })]) {
      const result = await createOpenDataClient({ fetchImpl: transport(() => response), now: () => NOW }).getPublicProduct(CODE);
      expect(result).toMatchObject({ status: 'unavailable', items: [] });
    }
  });

  it('ends a hanging request inside its time budget and aborts the transport', async () => {
    vi.useFakeTimers(); vi.setSystemTime(NOW);
    let signal: AbortSignal | undefined;
    const fetchImpl = transport((_url, init) => { signal = init?.signal ?? undefined; return new Promise<Response>(() => {}); });
    const pending = createOpenDataClient({ fetchImpl, timeoutMs: 20 }).getPublicProduct(CODE);
    await vi.advanceTimersByTimeAsync(21);
    expect(await pending).toMatchObject({ status: 'unavailable', items: [] });
    expect(signal?.aborted).toBe(true);
  });
});
