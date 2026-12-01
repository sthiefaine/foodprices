import { describe, expect, it, vi } from 'vitest';
import { buildHomeComparison, getHomeComparisons, homeSelections, type HomeComparisonReader } from './home-comparisons';
import type { ObservedPrice, PublicProduct, SearchResult } from './open-data-types';

const selection = homeSelections[0]!;
const NOW = Date.parse('2026-12-01T10:00:00Z');
const result = <T>(items: T[], patch: Partial<SearchResult<T>> = {}): SearchResult<T> => ({ status: 'ok', items, source: 'openprices', checkedAt: new Date(NOW).toISOString(), hasMore: false, ...patch });
// Test prices are isolated fixtures, never a fallback for real source failures.
const price = (id: number, patch: Partial<ObservedPrice> = {}): ObservedPrice => ({
  id, productCode: selection.code, priceMinor: 200, currency: 'EUR', date: '2026-10-01', pricePer: 'kg',
  location: { id: 8, name: 'Magasin test', city: 'Paris', lat: 48.85, lon: 2.35 },
  sourceUrl: `https://prices.openfoodfacts.org/prices/${id}`, proofUrl: null, discount: false, discountKnown: true, ...patch,
});
const product: PublicProduct = { code: selection.code, name: 'Nom reçu', brands: 'Marque reçue', quantityLabel: 'Format actuel reçu',
  imageUrl: null, ingredientsText: null, sourceUrl: `https://world.openfoodfacts.org/product/${selection.code}`, updatedAt: null, metadataSource: 'openfoodfacts' };
const card = (rows: ObservedPrice[]) => buildHomeComparison(selection, result([product]), result(rows));

describe('honest homepage product comparisons', () => {
  it('uses two dated source observations from one place and basis without quantity conversion', () => {
    const first = price(1), last = price(2, { date: '2026-11-01', priceMinor: 250 });
    const actual = card([last, first]);
    expect(actual).toMatchObject({ state: 'comparison', first, last, changePercent: 25, product, coverage: { receivedCount: 2 } });
    expect(actual.groupKey).toBeTruthy();
    expect(actual.last!.pricePer).toBe('kg');
    expect(actual).not.toHaveProperty('historicalQuantity');
  });

  it('never pairs different stores, bases or products', () => {
    const actual = card([price(1), price(2, { date: '2026-11-01', location: { ...price(1).location, id: 9 } }),
      price(3, { date: '2026-11-02', pricePer: 'pack' }), price(4, { date: '2026-11-03', productCode: '5449000000996' })]);
    expect(actual).toMatchObject({ state: 'single', first: null, last: { id: 2 }, changePercent: null, coverage: { receivedCount: 3, rejectedCount: 1 } });
  });

  it('requires distinct dates and unambiguous amounts at both endpoints', () => {
    expect(card([price(1), price(2, { priceMinor: 250 })]).state).toBe('single');
    expect(card([price(1), price(2, { priceMinor: 250 }), price(3, { date: '2026-11-01' })]).state).toBe('single');
    expect(card([price(1), price(2, { date: '2026-11-01' }), price(3, { date: '2026-11-01', priceMinor: 250 })]).state).toBe('single');
    // Same-day duplicate amounts do not make endpoints ambiguous.
    expect(card([price(1), price(2), price(3, { date: '2026-11-01', priceMinor: 250 })]).changePercent).toBe(25);
  });

  it('does not compare undocumented promotions or unknown promotion states', () => {
    expect(card([price(1, { discount: true }), price(2, { discount: true, date: '2026-11-01' })])).toMatchObject({ state: 'single', first: null, changePercent: null });
    expect(card([price(1, { discountKnown: false }), price(2, { discountKnown: false, date: '2026-11-01' })])).toMatchObject({ state: 'single', first: null, changePercent: null, groupKey: null });
    expect(card([price(1), price(2, { discount: true, date: '2026-11-01' })]).state).toBe('single');
  });

  it('retains an unknown-basis amount separately without substituting it into the kilo view', () => {
    const actual = card([price(1, { pricePer: 'unknown' })]);
    expect(actual).toMatchObject({ state: 'empty', last: null, first: null, changePercent: null });
    expect(actual.byBasis.unknown).toMatchObject({ state: 'single', last: { pricePer: 'unknown', priceMinor: 200 }, first: null, changePercent: null, receivedCount: 1 });
  });

  it('prefers a valid non-promotional pair over a newer promotional observation', () => {
    expect(card([price(1), price(2, { date: '2026-11-01' }), price(3, { date: '2026-11-20', discount: true })])).toMatchObject({ state: 'comparison', first: { id: 1 }, last: { id: 2 } });
  });

  it('chooses the newest valid group deterministically without maximizing price differences', () => {
    const rows = [price(1), price(2, { date: '2026-11-01', priceMinor: 900 }),
      price(3, { location: { ...price(1).location, id: 9 } }), price(4, { date: '2026-11-15', location: { ...price(1).location, id: 9 }, priceMinor: 201 })];
    expect(card(rows)).toMatchObject({ first: { id: 3 }, last: { id: 4 }, changePercent: .5 });
    expect(rows.map(row => row.id)).toEqual([1, 2, 3, 4]);
  });

  it('keeps bounded-source coverage and failures separate from missing observations', () => {
    const actual = buildHomeComparison(selection, result([], { status: 'rate-limited', source: 'openfoodfacts' }),
      result([price(1)], { partial: true, rejectedCount: 3, since: '2025-12-01' }));
    expect(actual).toMatchObject({ product: null, productStatus: 'rate-limited', state: 'single', historyStatus: 'ok', coverage: { partial: true, rejectedCount: 3, receivedCount: 1, since: '2025-12-01' } });
    expect(buildHomeComparison(selection, result([]), result([]))).toMatchObject({ state: 'empty', first: null, last: null, changePercent: null });
    expect(buildHomeComparison(selection, result([ { ...product, code: '5449000000996' } ]), result([])).product).toBeNull();
    expect(buildHomeComparison(selection, result([]), result([], { hasMore: true })).coverage.partial).toBe(true);
  });

  it('defaults solids to declared kilo prices and Coca-Cola to declared litre prices', () => {
    expect(homeSelections.map(item => item.defaultBasis)).toEqual(['kg', 'L', 'kg', 'kg']);
    const cola = homeSelections[1]!;
    const actual = buildHomeComparison(cola, result([]), result([
      price(1, { productCode: cola.code, pricePer: 'pack' }),
      price(2, { productCode: cola.code, pricePer: 'L' }),
      price(3, { productCode: cola.code, pricePer: 'L', date: '2026-11-01', priceMinor: 220 }),
    ]));
    expect(actual).toMatchObject({ defaultBasis: 'L', state: 'comparison', first: { id: 2, pricePer: 'L' }, last: { id: 3, pricePer: 'L' } });
    expect(actual.byBasis.pack).toMatchObject({ state: 'single', first: null, last: { id: 1 }, receivedCount: 1 });
    expect(actual.byBasis.kg).toMatchObject({ state: 'empty', first: null, last: null, receivedCount: 0 });
  });

  it('does not silently fall back to package prices even with a current product quantity', () => {
    const actual = card([price(1, { pricePer: 'pack' }), price(2, { pricePer: 'pack', date: '2026-11-01', priceMinor: 250 })]);
    expect(actual).toMatchObject({ state: 'empty', first: null, last: null, changePercent: null, coverage: { receivedCount: 2 } });
    expect(actual.byBasis.pack).toMatchObject({ state: 'comparison', first: { id: 1, priceMinor: 200 }, last: { id: 2, priceMinor: 250 }, changePercent: 25 });
    expect(actual.byBasis.kg).toMatchObject({ state: 'empty', receivedCount: 0 });
    expect(actual.product!.quantityLabel).toBe(product.quantityLabel);
  });

  it('builds every declared-basis view independently without mixing endpoint units', () => {
    const rows = [price(1), price(2, { pricePer: 'pack', date: '2026-11-01' }),
      price(3, { pricePer: 'unknown' }), price(4, { pricePer: 'L', date: '2026-11-02' })];
    const actual = card(rows);
    for (const [basis, variant] of Object.entries(actual.byBasis)) {
      expect(variant.state).toBe('single');
      expect(variant.last!.pricePer).toBe(basis);
      expect(variant.first).toBeNull();
      expect(variant.changePercent).toBeNull();
      expect(variant.receivedCount).toBe(1);
    }
    expect(rows.map(row => row.id)).toEqual([1, 2, 3, 4]);
  });

  it('does not turn malformed amounts or dates into a fallback single price', () => {
    expect(card([price(1, { priceMinor: NaN }), price(2, { date: '2026-02-30' }), price(3, { id: -1 })])).toMatchObject({ state: 'empty', coverage: { rejectedCount: 3 } });
  });

  it('bounds lookups to four identities, forwards the city and isolates rejected calls', async () => {
    const reader: HomeComparisonReader = {
      getPublicProduct: vi.fn(async () => { throw new Error('OFF unavailable'); }),
      getObservedPriceHistory: vi.fn(async (code, city) => {
        if (code === homeSelections[1]!.code) throw new Error('Prices unavailable');
        return result([price(1, { productCode: code })]);
      }),
    };
    const actual = await getHomeComparisons('lille', reader, () => NOW);
    expect(actual).toHaveLength(4);
    expect(reader.getPublicProduct).toHaveBeenCalledTimes(4);
    expect(reader.getObservedPriceHistory).toHaveBeenCalledTimes(4);
    for (const item of homeSelections) expect(reader.getObservedPriceHistory).toHaveBeenCalledWith(item.code, 'lille');
    expect(actual[0]).toMatchObject({ product: null, productStatus: 'unavailable', state: 'single' });
    expect(actual[1]).toMatchObject({ product: null, state: 'empty', historyStatus: 'unavailable', coverage: { checkedAt: new Date(NOW).toISOString() } });
  });

  it('keeps explicit rate-limit states instead of filling the card with demo prices', async () => {
    const actual = await getHomeComparisons('montpellier', { getPublicProduct: async () => result([], { status: 'rate-limited', source: 'openfoodfacts' }),
      getObservedPriceHistory: async () => result([], { status: 'rate-limited' }) }, () => NOW);
    expect(actual.every(item => item.state === 'empty' && item.historyStatus === 'rate-limited' && item.productStatus === 'rate-limited')).toBe(true);
  });
});
