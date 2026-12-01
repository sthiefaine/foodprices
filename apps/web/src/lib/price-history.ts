import type { ObservedPrice } from './open-data-types';

export interface PriceHistoryGroup {
  key: string;
  productCode: string;
  location: ObservedPrice['location'];
  pricePer: Exclude<ObservedPrice['pricePer'], 'unknown'>;
  discount: boolean;
  observations: ObservedPrice[];
  /** Difference between observed amounts; never evidence of a change in package size. */
  changePercent: number | null;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function locationKey(location: ObservedPrice['location']): string {
  if (Number.isSafeInteger(location.id) && location.id! > 0) return `openprices:${location.id}`;
  return JSON.stringify([location.lat, location.lon, location.name.normalize('NFKC').trim().toLocaleLowerCase('fr').replace(/\s+/g, ' ')]);
}

/** Group only declared bases within one product, place and promotion status. Unknown bases stay in the raw list. */
export function groupPriceHistory(prices: readonly ObservedPrice[]): PriceHistoryGroup[] {
  const groups = new Map<string, PriceHistoryGroup>(), seen = new Set<number>();
  for (const price of prices) {
    if (seen.has(price.id) || !Number.isSafeInteger(price.id) || price.id <= 0 || price.currency !== 'EUR' || !Number.isSafeInteger(price.priceMinor) || price.priceMinor <= 0 || !validDate(price.date)) continue;
    seen.add(price.id);
    if (price.pricePer === 'unknown' || price.discountKnown === false) continue;
    const key = JSON.stringify([price.productCode, locationKey(price.location), price.pricePer, price.discount]);
    let group = groups.get(key);
    if (!group) {
      group = { key, productCode: price.productCode, location: price.location, pricePer: price.pricePer, discount: price.discount, observations: [], changePercent: null };
      groups.set(key, group);
    }
    group.observations.push(price);
  }
  for (const group of groups.values()) {
    group.observations.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
    const first = group.observations[0]!, last = group.observations.at(-1)!;
    // The source's boolean discount flag does not document comparable loyalty/lot conditions.
    if (group.discount || first.date === last.date) continue;
    const firstAmounts = new Set(group.observations.filter((price) => price.date === first.date).map((price) => price.priceMinor));
    const lastAmounts = new Set(group.observations.filter((price) => price.date === last.date).map((price) => price.priceMinor));
    // Several prices on an endpoint date leave no defensible single before/after amount.
    if (firstAmounts.size === 1 && lastAmounts.size === 1) group.changePercent = (last.priceMinor - first.priceMinor) / first.priceMinor * 100;
  }
  return [...groups.values()].sort((a, b) => b.observations.length - a.observations.length || a.key.localeCompare(b.key));
}
