import { describe, expect, it } from 'vitest';
import {
  cities, retailers, stores, products, nationalProducts, mddProducts, observations, commodities,
  collectionRuns, datasetMeta, getProduct, getProductHistory, getLatestObservation, getProductOffers, filterProducts,
} from './index';

describe('qualified scope and explicitly synthetic fixtures', () => {
  it('keeps the agreed 43 nationals, 13 MDD categories per retailer and 15 stores', () => {
    expect(cities).toHaveLength(5);
    expect(retailers).toHaveLength(5);
    expect(stores).toHaveLength(15);
    expect(stores.filter((store) => store.phase === 'core')).toHaveLength(10);
    expect(nationalProducts).toHaveLength(43);
    expect(nationalProducts.filter((product) => product.pilot)).toHaveLength(20);
    expect(mddProducts).toHaveLength(65);
    expect(products).toHaveLength(108);
    for (const retailer of retailers) expect(mddProducts.filter((product) => product.retailerId === retailer.id)).toHaveLength(13);
    expect(new Set(products.map((product) => product.id)).size).toBe(108);
  });

  it('does not invent collected sources or qualification', () => {
    expect(datasetMeta.isDemo).toBe(true);
    expect(datasetMeta.qualifiedStoreCount).toBe(0);
    expect(datasetMeta.liveSourceCount).toBe(0);
    expect(stores.every((store) => store.status === 'candidate')).toBe(true);
    expect(collectionRuns.every((run) => run.status === 'not-started' && run.successfulOffers === 0)).toBe(true);
    expect(observations.every((observation) => observation.isDemo === true)).toBe(true);
    expect(commodities.every((commodity) => commodity.isDemo === true)).toBe(true);
  });

  it('has at most 840 offers per date, with each MDD confined to its retailer', () => {
    const latest = observations.filter((observation) => observation.date.startsWith('2026-11-30'));
    expect(latest).toHaveLength(840);
    const storeMap = new Map(stores.map((store) => [store.id, store]));
    for (const product of mddProducts) {
      expect(getProductOffers(product.id).every(({ store }) => store.retailerId === product.retailerId)).toBe(true);
      for (const observation of getProductHistory(product.id)) expect(storeMap.get(observation.storeId)?.retailerId).toBe(product.retailerId);
    }
  });

  it('offers six deterministic monthly snapshots without fake live updates', () => {
    const history = getProductHistory('huile-tournesol-lesieur', 'montpellier-carrefour-lattes');
    expect(history).toHaveLength(6);
    expect(history[0]?.date).toBe('2026-06-30T08:00:00.000Z');
    expect(history.at(-1)?.date).toBe(datasetMeta.asOf);
    expect(history.every((point) => point.priceMinor === null || Number.isInteger(point.priceMinor))).toBe(true);
    expect(getLatestObservation('huile-tournesol-lesieur', 'montpellier-carrefour-lattes')).toEqual(history.at(-1));
  });

  it('keeps a missing latest price explicit rather than returning an older price', () => {
    const absent = observations.find((point) => point.date.startsWith('2026-11-30') && point.priceMinor === null);
    expect(absent).toBeDefined();
    expect(getLatestObservation(absent!.productId, absent!.storeId)?.priceMinor).toBeNull();
    expect(observations.filter((point) => point.availability !== 'available').every((point) => point.priceMinor === null)).toBe(true);
  });

  it('keeps quantities and material links internally consistent', () => {
    const commodityIds = new Set(commodities.map((commodity) => commodity.id));
    for (const product of products) {
      expect(product.quantity).toBeGreaterThan(0);
      expect(product.commodityIds.every((id) => commodityIds.has(id))).toBe(true);
    }
    expect(getProduct('yaourt-nature-danone')?.quantity).toBe(500);
    expect(getProduct('huile-tournesol-lesieur')?.quantityUnit).toBe('ml');
    expect(getProduct('flocons-avoine-quaker')?.quantityUnit).toBe('g');
    const tuna = getProduct('thon-naturel-petit-navire')!;
    expect(tuna.quantity).toBe(140);
    expect(tuna.drainedQuantity).toBe(93);
    expect(tuna.quantityBasis).toBe('DRAINED');
    expect(tuna.unitLabel).toBe('€/kg égoutté');
    const tunaObservation = getProductHistory(tuna.id)[0]!;
    expect(tunaObservation.packQuantity).toBe(140);
    expect(tunaObservation.drainedQuantity).toBe(93);
    expect(tunaObservation.quantityBasis).toBe('DRAINED');
    expect(getProduct('pois-chiches-daucy')?.quantity).toBe(400);
    expect(getProduct('pois-chiches-daucy')?.drainedQuantity).toBe(265);
    expect(getProduct('tomates-concassees-mutti')?.quantityBasis).toBe('NET');
  });

  it('filters on city, retailer, category, range and accent-insensitive search', () => {
    expect(filterProducts({ query: 'avoine', mdd: false })).toHaveLength(1);
    expect(filterProducts({ query: 'colza', retailer: 'carrefour' }).every((product) => !product.mdd || product.retailerId === 'carrefour')).toBe(true);
    expect(filterProducts({ city: 'paris', retailer: 'u' })).toHaveLength(0);
    expect(filterProducts({ category: 'huiles', mdd: false })).toHaveLength(3);
    expect(filterProducts({ query: 'ble', mdd: false }).some((product) => product.slug === 'farine-t55-francine')).toBe(true);
  });
});
