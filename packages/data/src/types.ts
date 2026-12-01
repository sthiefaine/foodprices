export type CitySlug = 'montpellier' | 'paris' | 'lyon' | 'bordeaux' | 'lille';
export type RetailerSlug = 'carrefour' | 'leclerc' | 'auchan' | 'u' | 'monoprix';
export type QuantityUnit = 'g' | 'ml' | 'piece';
export type ImageKind = 'oil' | 'oats' | 'yogurt' | 'milk' | 'pasta' | 'rice' | 'flour' | 'sugar' | 'coffee' | 'chocolate' | 'chips' | 'can' | 'bread' | 'butter' | 'drink' | 'generic';
export interface City { id: CitySlug; label: string; region: string; description: string }
export interface Retailer { id: RetailerSlug; name: string; color: string; shortName: string }
export interface Store { id: string; name: string; retailerId: RetailerSlug; cityId: CitySlug; commune: string; channel: 'drive' | 'retrait-pieton' | 'retrait-magasin'; phase: 'core' | 'extension'; status: 'candidate'; sourceUrl: string; addressNote?: string }
export interface Product { id: string; slug: string; name: string; brand: string; category: string; categoryLabel: string; quantity: number; quantityUnit: QuantityUnit; quantityBasis?: 'NET' | 'DRAINED' | 'COUNT'; drainedQuantity?: number; unitLabel: string; packLabel: string; ingredients: string[]; commodityIds: string[]; imageKind: ImageKind; mdd: boolean; retailerId?: RetailerSlug; nationalCandidate: boolean; pilot: boolean }
export interface PriceObservation { id: string; productId: string; storeId: string; date: string; priceMinor: number | null; regularPriceMinor: number | null; availability: 'available' | 'out-of-stock' | 'not-listed' | 'unknown'; technicalStatus: 'success' | 'not-attempted' | 'parse-error' | 'access-denied'; isDemo: true; promoLabel?: string; packQuantity: number; packUnit: QuantityUnit; quantityBasis?: 'NET' | 'DRAINED' | 'COUNT'; drainedQuantity?: number }
export interface SeriesPoint { date: string; value: number }
export interface Commodity { id: string; name: string; description: string; nativeUnit: string; currency: 'EUR' | 'USD'; frequency: 'weekly' | 'monthly' | 'annual'; sourceName: string; sourceUrl: string; status: 'candidate' | 'needs-qualification'; relationship: 'upstream' | 'proxy'; data: SeriesPoint[]; isDemo: true; color: string }
export interface FormatChange { id: string; productId: string; oldQuantity: number; newQuantity: number; quantityUnit: QuantityUnit; oldPriceMinor: number; newPriceMinor: number; date: string; status: 'demo'; description: string }
export interface CollectionRun { id: string; storeId: string; scheduledAt: string; status: 'not-started' | 'candidate'; expectedOffers: number; successfulOffers: number; note: string }
export interface CatalogueFilters { city?: CitySlug; retailer?: RetailerSlug; category?: string; query?: string; mdd?: boolean }
