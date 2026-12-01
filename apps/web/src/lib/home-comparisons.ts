/** Server reader for a bounded editorial selection, never a sales ranking. */
import type { CitySlug } from '@foodprices/data';
import { getObservedPriceHistory, getPublicProduct } from './open-data';
import type { ObservedPrice, PublicProduct, SearchResult } from './open-data-types';
import { groupPriceHistory } from './price-history';

export type HomeComparisonBasis = ObservedPrice['pricePer'];
export interface HomeSelection { code: string; category: string; label: string; defaultBasis: 'kg' | 'L' }

/** Identity references only: amounts, photos and current formats always come from live readers.
 * Nutella: https://openfoodfacts.github.io/documentation/docs/Product-Opener/v2/products/get-product-by-code/
 * Coca-Cola: https://www.auchan.fr/coca-cola-boisson-gazeuse-aux-extraits-vegetaux-original-boite/pr-C1206445
 * Barilla: https://www.chronodrive.com/barilla--spaghetti-n5-P16179
 * Président: https://www.auchan.fr/president-beurre-gastronomique-doux-82-mg/pr-C1590127
 */
export const homeSelections: readonly HomeSelection[] = [
  { code: '3017620422003', category: 'Pâte à tartiner', label: 'Nutella', defaultBasis: 'kg' },
  { code: '5449000000996', category: 'Boisson', label: 'Coca-Cola original', defaultBasis: 'L' },
  { code: '8076800195057', category: 'Pâtes', label: 'Spaghetti n°5 Barilla', defaultBasis: 'kg' },
  { code: '3228020470161', category: 'Beurre', label: 'Beurre doux Président', defaultBasis: 'kg' },
];

export interface HomeComparisonVariant {
  basis: HomeComparisonBasis;
  state: 'comparison' | 'single' | 'empty';
  first: ObservedPrice | null;
  last: ObservedPrice | null;
  groupKey: string | null;
  changePercent: number | null;
  receivedCount: number;
}

export interface HomeComparisonCard extends HomeSelection {
  product: PublicProduct | null;
  productStatus: SearchResult<PublicProduct>['status'];
  historyStatus: SearchResult<ObservedPrice>['status'];
  /** Root values mirror the default declared basis, never a package-price fallback. */
  state: HomeComparisonVariant['state'];
  first: ObservedPrice | null;
  last: ObservedPrice | null;
  groupKey: string | null;
  changePercent: number | null;
  byBasis: Record<HomeComparisonBasis, HomeComparisonVariant>;
  coverage: { checkedAt: string; since?: string; partial: boolean; rejectedCount: number; receivedCount: number };
}

function usable(price: ObservedPrice, code: string): boolean {
  if (price.productCode !== code || !Number.isSafeInteger(price.id) || price.id <= 0 || price.currency !== 'EUR' || !Number.isSafeInteger(price.priceMinor) || price.priceMinor <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(price.date)) return false;
  const date = new Date(`${price.date}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === price.date;
}

/** Two unique endpoint amounts from one declared place/base/promotion status.
 * A pair of past observations is not a continuous trend or a format history.
 * Undocumented promotional terms cannot establish comparable offers.
 */
function comparisonVariant(observations: ObservedPrice[], basis: HomeComparisonBasis): HomeComparisonVariant {
  const groups = groupPriceHistory(observations);
  const group = groups.filter(item => !item.discount && item.changePercent !== null).sort((a, b) =>
    b.observations.at(-1)!.date.localeCompare(a.observations.at(-1)!.date) || b.observations.length - a.observations.length || a.key.localeCompare(b.key)
  )[0];
  const latest = [...observations].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)[0] ?? null;
  const singleGroup = latest ? groups.find(item => item.observations.some(price => price.id === latest.id)) : undefined;
  return {
    basis,
    state: group ? 'comparison' : latest ? 'single' : 'empty',
    first: group?.observations[0] ?? null,
    last: group?.observations.at(-1) ?? latest,
    groupKey: group?.key ?? singleGroup?.key ?? null,
    changePercent: group?.changePercent ?? null,
    receivedCount: observations.length,
  };
}

export function buildHomeComparison(selection: HomeSelection, productResult: SearchResult<PublicProduct>, historyResult: SearchResult<ObservedPrice>): HomeComparisonCard {
  const observations = historyResult.items.filter(price => usable(price, selection.code));
  // Each view uses only its explicitly declared source basis. In particular,
  // today's quantity must never turn a historical package amount into €/kg or €/L.
  const byBasis = Object.fromEntries((['pack', 'kg', 'L', 'unknown'] as const).map(basis => [
    basis, comparisonVariant(observations.filter(price => price.pricePer === basis), basis),
  ])) as Record<HomeComparisonBasis, HomeComparisonVariant>;
  const selected = byBasis[selection.defaultBasis];
  return {
    ...selection,
    product: productResult.items.find(product => product.code === selection.code) ?? null,
    productStatus: productResult.status,
    historyStatus: historyResult.status,
    state: selected.state,
    first: selected.first,
    last: selected.last,
    groupKey: selected.groupKey,
    changePercent: selected.changePercent,
    byBasis,
    coverage: {
      checkedAt: historyResult.checkedAt,
      since: historyResult.since,
      partial: historyResult.hasMore || Boolean(historyResult.partial),
      rejectedCount: (historyResult.rejectedCount ?? 0) + historyResult.items.length - observations.length,
      receivedCount: observations.length,
    },
  };
}

export interface HomeComparisonReader {
  getPublicProduct(code: string): Promise<SearchResult<PublicProduct>>;
  getObservedPriceHistory(code: string, city: CitySlug): Promise<SearchResult<ObservedPrice>>;
}
const defaultReader: HomeComparisonReader = { getPublicProduct, getObservedPriceHistory };

/** Four products, one metadata lookup and one bounded history lookup each.
 * The history reader caps each lookup at three pages. No per-observation enrichment.
 * Individual failures retain the other cards and never substitute demonstration prices.
 */
export async function getHomeComparisons(city: CitySlug, reader: HomeComparisonReader = defaultReader, now: () => number = Date.now): Promise<HomeComparisonCard[]> {
  const fallback = <T>(source: SearchResult<T>['source']): SearchResult<T> => ({ status: 'unavailable', items: [], hasMore: false, source, checkedAt: new Date(now()).toISOString() });
  return Promise.all(homeSelections.map(async selection => {
    const [product, history] = await Promise.all([
      Promise.resolve().then(() => reader.getPublicProduct(selection.code)).catch(() => fallback<PublicProduct>('openfoodfacts')),
      Promise.resolve().then(() => reader.getObservedPriceHistory(selection.code, city)).catch(() => fallback<ObservedPrice>('openprices')),
    ]);
    return buildHomeComparison(selection, product, history);
  }));
}
