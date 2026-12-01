import type { CitySlug } from '@foodprices/data';

export type PublicDataSource = 'openfoodfacts' | 'openprices';

export interface PublicProduct {
  code: string;
  name: string;
  brands: string;
  quantityLabel: string | null;
  imageUrl: string | null;
  ingredientsText: string | null;
  sourceUrl: string;
  updatedAt: string | null;
  /** Open Prices also keeps a periodically synchronized subset of OFF metadata. */
  metadataSource: PublicDataSource;
}

export interface ObservedPrice {
  id: number;
  productCode: string;
  priceMinor: number;
  currency: 'EUR';
  date: string;
  /** Only the basis declared on the price record, never inferred from today's product. */
  pricePer: 'pack' | 'kg' | 'L' | 'unknown';
  location: { id?: number; name: string; city: string | null; lat: number; lon: number };
  sourceUrl: string;
  proofUrl: string | null;
  discount: boolean;
  /** false when the source omitted the discount flag; absence is not evidence of no promotion. */
  discountKnown?: boolean;
}

export interface LocalPriceItem { product: PublicProduct | null; price: ObservedPrice }

export interface SearchResult<T> {
  status: 'ok' | 'unavailable' | 'rate-limited';
  items: T[];
  hasMore: boolean;
  source: PublicDataSource;
  checkedAt: string;
  rejectedCount?: number;
  retryAfterSeconds?: number;
  /** Public price queries are bounded to the previous year. */
  since?: string;
  /** A bounded history stopped before all source pages were read. */
  partial?: boolean;
}

export const publicAreas: Readonly<Record<CitySlug, { label: string; lat: number; lon: number; radiusKm: number }>> = {
  montpellier: { label: 'Montpellier', lat: 43.6108, lon: 3.8767, radiusKm: 20 },
  paris: { label: 'Paris', lat: 48.8566, lon: 2.3522, radiusKm: 20 },
  lyon: { label: 'Lyon', lat: 45.7640, lon: 4.8357, radiusKm: 20 },
  bordeaux: { label: 'Bordeaux', lat: 44.8378, lon: -0.5792, radiusKm: 20 },
  lille: { label: 'Lille', lat: 50.6292, lon: 3.0573, radiusKm: 20 },
};
