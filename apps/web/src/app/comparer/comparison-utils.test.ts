import { describe, expect, it } from 'vitest';
import { buildComparisonRows, commonBasketTotals, comparablePrice, equivalentMdd } from './comparison-utils';
import type { PriceObservation, Product, Store } from '@foodprices/data';

const product: Product = { id: 'oats', slug: 'oats', name: 'Avoine', brand: 'Exemple', category: 'cereal', categoryLabel: 'Céréales', quantity: 500, quantityUnit: 'g', unitLabel: '€/kg', packLabel: '500 g', ingredients: ['Avoine'], commodityIds: [], imageKind: 'oats', mdd: false, nationalCandidate: true, pilot: true };
const store = (id: string): Store => ({ id, name: id, retailerId: id === 'a' ? 'carrefour' : 'leclerc', cityId: 'montpellier', commune: 'Montpellier', channel: 'drive', phase: 'core', status: 'candidate', sourceUrl: 'https://example.org' });
const observation = (id: string, priceMinor: number | null): PriceObservation => ({ id, productId: 'oats', storeId: id, date: '2026-11-30', priceMinor, regularPriceMinor: priceMinor, availability: priceMinor == null ? 'out-of-stock' : 'available', technicalStatus: 'success', isDemo: true, packQuantity: 500, packUnit: 'g' });

describe('Comparaison par panier commun', () => {
  it('exclut une référence manquante de tous les totaux, sans remplacer le prix par zéro', () => {
    const products = [product, { ...product, id: 'second' }];
    const stores = [store('a'), store('b')];
    const rows = buildComparisonRows(products, stores, (id, context) => ({ ...(id === 'second' && context === 'b' ? observation(context, null) : observation(context, context === 'a' ? 150 : 200)), productId: id }));
    expect(commonBasketTotals(rows, stores)).toMatchObject({ totals: [150, 200], comparableCount: 1 });
  });
  it('refuse un conditionnement différent même si un prix existe', () => {
    expect(comparablePrice(product, { ...observation('a', 150), packQuantity: 450 }).priceMinor).toBeNull();
  });
  it('garde le prix ordinaire inconnu et le paiement immédiat séparés', () => {
    const discounted = { ...observation('a', 150), regularPriceMinor: null };
    expect(comparablePrice(product, discounted, 'regular').priceMinor).toBeNull();
    expect(comparablePrice(product, discounted, 'payable').priceMinor).toBe(150);
  });
  it('ne calcule pas un panier comparatif à partir d’un seul magasin', () => {
    const rows = buildComparisonRows([product], [store('a')], () => observation('a', 150));
    expect(rows[0]?.comparable).toBe(false);
  });
  it('ne rapproche pas deux MDD de poids différents', () => {
    const mdd = { ...product, mdd: true, retailerId: 'carrefour' as const };
    expect(equivalentMdd(mdd, 'leclerc', [{ ...mdd, retailerId: 'leclerc', quantity: 450 }])).toBeUndefined();
  });
  it('ne mélange pas des dates de prix différentes dans un panier commun', () => {
    const rows = buildComparisonRows([product], [store('a'), store('b')], (_, context) => ({ ...observation(context, 150), date: context === 'a' ? '2026-11-30' : '2026-10-31' }));
    expect(commonBasketTotals(rows, [store('a'), store('b')]).comparableCount).toBe(0);
  });
  it('refuse un prix associé à un autre magasin que le contexte demandé', () => {
    const rows = buildComparisonRows([product], [store('a'), store('b')], () => observation('other-store', 150));
    expect(rows[0]?.cells.every((cell) => cell.priceMinor === null)).toBe(true);
  });
  it('garde une quantité égouttée inconnue hors des comparaisons publiables', () => {
    const drainedProduct = { ...product, quantityBasis: 'DRAINED' as const, drainedQuantity: 265 };
    const missingDrain = { ...observation('a', 150), quantityBasis: 'DRAINED' as const };
    expect(comparablePrice(drainedProduct, missingDrain).priceMinor).toBeNull();
  });
});
