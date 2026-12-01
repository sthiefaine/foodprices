import type { ObservedPrice } from '@/lib/open-data-types';

export const euro = (minor: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(minor / 100);

export function observedDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date indisponible' : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date);
}

export function priceUnit(pricePer: ObservedPrice['pricePer']): string {
  return pricePer === 'kg' ? '/kg' : pricePer === 'L' ? '/L' : '';
}

export function priceBasis(pricePer: ObservedPrice['pricePer']): string {
  return pricePer === 'pack' ? 'Prix du paquet relevé' : pricePer === 'kg' ? 'Prix au kilo déclaré' : pricePer === 'L' ? 'Prix au litre déclaré' : 'Base du prix non précisée';
}

export function explorerHref(city: string, query?: string, page = 1): string {
  const params = new URLSearchParams({ ville: city });
  if (query) params.set('q', query);
  if (page > 1) params.set('page', String(page));
  return `/explorer?${params}`;
}

export function productHref(code: string, city: string): string {
  return `/explorer/${encodeURIComponent(code)}?${new URLSearchParams({ ville: city })}`;
}
