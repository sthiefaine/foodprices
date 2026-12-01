import { describe, expect, it } from 'vitest';
import type { ObservedPrice } from './open-data-types';
import { groupPriceHistory } from './price-history';

const price = (id: number, patch: Partial<ObservedPrice> = {}): ObservedPrice => ({
  id, productCode: '8426796470179', priceMinor: 200, currency: 'EUR', date: '2026-11-01', pricePer: 'pack',
  location: { id: 8, name: 'Même magasin', city: 'Montpellier', lat: 43.61, lon: 3.87 },
  sourceUrl: `https://prices.openfoodfacts.org/prices/${id}`, proofUrl: null, discount: false, ...patch,
});

describe('honest history groups', () => {
  it('separates place, product, declared basis and promotion instead of inventing a shared trend', () => {
    const rows = [price(1), price(2, { location: { ...price(1).location, id: 9 } }), price(3, { productCode: '3017620422003' }), price(4, { pricePer: 'kg' }), price(5, { pricePer: 'L' }), price(6, { discount: true }), price(7, { pricePer: 'unknown' })];
    const groups = groupPriceHistory(rows);
    expect(groups).toHaveLength(6);
    expect(groups.every((group) => group.observations.length === 1 && group.changePercent === null)).toBe(true);
    expect(rows).toHaveLength(7);
  });

  it('sorts real calendar dates, deduplicates records and compares observed amounts only', () => {
    const earlier = price(1, { priceMinor: 149 }), later = price(2, { date: '2026-11-30', priceMinor: 161 });
    const rows = [later, earlier, earlier];
    const [group] = groupPriceHistory(rows);
    expect(group?.observations.map((row) => row.id)).toEqual([1, 2]);
    expect(group?.changePercent).toBeCloseTo(8.05369, 4);
    expect(group).not.toHaveProperty('quantity');
    expect(rows.map((row) => row.id)).toEqual([2, 1, 1]);
  });

  it('does not claim temporal change from same-day prices or conflicting endpoint prices', () => {
    expect(groupPriceHistory([price(1), price(2, { priceMinor: 250 })])[0]?.changePercent).toBeNull();
    expect(groupPriceHistory([price(1), price(2, { priceMinor: 250 }), price(3, { date: '2026-11-30', priceMinor: 260 })])[0]?.changePercent).toBeNull();
  });

  it('does not calculate an apparent change across promotions with undocumented terms', () => {
    const [group] = groupPriceHistory([price(1, { discount: true }), price(2, { discount: true, date: '2026-11-30', priceMinor: 250 })]);
    expect(group?.observations).toHaveLength(2);
    expect(group?.changePercent).toBeNull();
    expect(groupPriceHistory([price(3, { discountKnown: false })])).toEqual([]);
  });

  it('uses stable source location identity and conservative coordinate/name fallback', () => {
    expect(groupPriceHistory([price(1), price(2, { location: { ...price(1).location, name: 'Magasin renommé' } })])).toHaveLength(1);
    const noId = { name: 'Même magasin', city: 'Montpellier', lat: 43.61, lon: 3.87 };
    expect(groupPriceHistory([price(1, { location: noId }), price(2, { location: { ...noId, name: ' Même   magasin ' } })])).toHaveLength(1);
    expect(groupPriceHistory([price(1, { location: noId }), price(2, { location: { ...noId, lon: 3.87001 } })])).toHaveLength(2);
  });

  it('rejects unusable monetary observations instead of feeding invalid points to a graph', () => {
    expect(groupPriceHistory([price(1, { priceMinor: 0 }), price(2, { priceMinor: NaN }), price(3, { date: '2026-02-30' }), price(4, { id: -1 })])).toEqual([]);
  });
});
