import { randomUUID } from 'node:crypto';
import {
  cities, retailers, stores, products, commodities, datasetMeta, getProduct,
  getLatestObservation, type CitySlug, type RetailerSlug,
  type PriceObservation, type Product, type Commodity,
} from '@foodprices/data';
import { calculateUnitPrice } from '@foodprices/domain';
import { getDataMode } from './runtime';

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export function query(request: Request, allowed: readonly string[]): URLSearchParams {
  const params = new URL(request.url).searchParams;
  for (const name of params.keys()) {
    if (!allowed.includes(name)) throw new ApiError(400, 'UNKNOWN_PARAMETER', `Le paramètre « ${name} » n’est pas pris en charge.`);
    if (params.getAll(name).length !== 1) throw new ApiError(400, 'DUPLICATE_PARAMETER', `Le paramètre « ${name} » doit être unique.`);
  }
  return params;
}

export function textParam(params: URLSearchParams, name: string, max = 100): string | undefined {
  const value = params.get(name);
  if (value === null) return undefined;
  const clean = value.trim();
  if (!clean || clean.length > max || /[\u0000-\u001f\u007f]/u.test(clean)) {
    throw new ApiError(400, 'INVALID_PARAMETER', `Le paramètre « ${name} » est vide ou trop long.`);
  }
  return clean;
}

export function enumParam<T extends string>(params: URLSearchParams, name: string, values: readonly T[]): T | undefined {
  const value = textParam(params, name);
  if (value !== undefined && !values.includes(value as T)) throw new ApiError(400, 'INVALID_PARAMETER', `La valeur de « ${name} » n’est pas reconnue.`);
  return value as T | undefined;
}

export function cityParam(params: URLSearchParams): CitySlug | undefined {
  return enumParam(params, 'city', cities.map(city => city.id));
}

export function retailerParam(params: URLSearchParams): RetailerSlug | undefined {
  return enumParam(params, 'retailer', retailers.map(retailer => retailer.id));
}

export function integerParam(params: URLSearchParams, name: string, fallback: number, max: number): number {
  const value = params.get(name);
  if (value === null) return fallback;
  if (!/^\d+$/u.test(value)) throw new ApiError(400, 'INVALID_PARAMETER', `« ${name} » doit être un entier positif.`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > max) throw new ApiError(400, 'INVALID_PARAMETER', `« ${name} » doit être compris entre 1 et ${max}.`);
  return parsed;
}

export function pagination(params: URLSearchParams) {
  const page = integerParam(params, 'page', 1, 10_000);
  const limit = integerParam(params, 'limit', 50, 200);
  return { page, limit, offset: (page - 1) * limit };
}

export function paginate<T>(items: readonly T[], params: URLSearchParams) {
  const { page, limit, offset } = pagination(params);
  return { items: items.slice(offset, offset + limit), pagination: { page, limit, total: items.length, totalPages: Math.ceil(items.length / limit), hasNextPage: offset + limit < items.length } };
}

function parseDay(value: string, name: string): number {
  const day = Date.parse(`${value}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value) || !Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, 'INVALID_DATE', `« ${name} » doit être une date réelle au format AAAA-MM-JJ.`);
  }
  return day;
}

export function dateRange(params: URLSearchParams, maximumDays = 366) {
  const to = textParam(params, 'to', 10) ?? datasetMeta.asOf.slice(0, 10);
  const end = parseDay(to, 'to');
  const from = textParam(params, 'from', 10) ?? new Date(end - (maximumDays - 1) * 86_400_000).toISOString().slice(0, 10);
  const start = parseDay(from, 'from');
  if (start > end || (end - start) / 86_400_000 + 1 > maximumDays) {
    throw new ApiError(400, 'INVALID_DATE_RANGE', `La période doit être ordonnée et ne pas dépasser ${maximumDays} jours.`);
  }
  return { from, to, contains: (date: string) => date.slice(0, 10) >= from && date.slice(0, 10) <= to };
}

export function csvParam(params: URLSearchParams, name: string, max: number): string[] | undefined {
  const raw = textParam(params, name, 30_000);
  if (raw === undefined) return undefined;
  const values = raw.split(',').map(value => value.trim());
  if (values.length > max || values.some(value => !/^[a-z0-9][a-z0-9-]{0,127}$/u.test(value)) || new Set(values).size !== values.length) {
    throw new ApiError(400, 'INVALID_PARAMETER', `« ${name} » doit contenir au plus ${max} identifiants distincts.`);
  }
  return values;
}

export function requireProduct(id: string): Product {
  if (!/^[a-z0-9][a-z0-9-]{0,127}$/u.test(id)) throw new ApiError(400, 'INVALID_PRODUCT_ID', 'L’identifiant du produit n’est pas valide.');
  const product = getProduct(id);
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Cette référence ne figure pas dans le catalogue candidat.');
  return product;
}

export function requireStore(id: string) {
  if (!/^[a-z0-9][a-z0-9-]{0,127}$/u.test(id)) throw new ApiError(400, 'INVALID_STORE_ID', 'L’identifiant du point de vente n’est pas valide.');
  const store = stores.find(value => value.id === id);
  if (!store) throw new ApiError(404, 'STORE_NOT_FOUND', 'Ce point de vente ne figure pas dans le panel candidat.');
  return store;
}

export function productDto(product: Product) {
  return {
    id: product.id, slug: product.slug, name: product.name, brand: product.brand,
    category: product.category, categoryLabel: product.categoryLabel,
    quantity: { value: String(product.quantity), unit: product.quantityUnit, basis: product.quantityUnit === 'piece' ? 'COUNT' : 'NET', drainedValue: product.drainedQuantity === undefined ? null : String(product.drainedQuantity) },
    comparisonBasis: product.quantityBasis ?? (product.quantityUnit === 'piece' ? 'COUNT' : 'NET'),
    unitLabel: product.unitLabel, packLabel: product.packLabel, mdd: product.mdd,
    retailerId: product.retailerId ?? null, pilot: product.pilot,
    ingredients: { status: 'unverified-demonstration', candidates: product.ingredients },
    commodityIds: product.commodityIds, qualificationStatus: 'candidate', isDemo: true,
  };
}

export function observationDto(observation: PriceObservation) {
  const basis = observation.quantityBasis ?? (observation.packUnit === 'piece' ? 'COUNT' : 'NET');
  const priced = observation.priceMinor !== null && observation.technicalStatus === 'success' && observation.availability === 'available';
  const normalizedPrice = priced ? calculateUnitPrice({
    priceMinor: observation.priceMinor!, quantity: String(observation.packQuantity), quantityUnit: observation.packUnit,
    basis, ...(observation.drainedQuantity === undefined ? {} : { drainedQuantity: String(observation.drainedQuantity) }),
  }) : null;
  return {
    id: observation.id, offerId: `${observation.storeId}::${observation.productId}`,
    productId: observation.productId, storeId: observation.storeId, observedAt: observation.date,
    payableMinor: observation.priceMinor, regularMinor: observation.regularPriceMinor, currency: 'EUR',
    quantity: { value: String(observation.packQuantity), unit: observation.packUnit, basis: observation.packUnit === 'piece' ? 'COUNT' : 'NET', drainedValue: observation.drainedQuantity === undefined ? null : String(observation.drainedQuantity) },
    comparisonBasis: basis,
    normalizedPrice: normalizedPrice && { value: normalizedPrice.value, unit: normalizedPrice.unit, basis: normalizedPrice.basis },
    availability: observation.availability, technicalStatus: observation.technicalStatus,
    promotion: observation.promoLabel ? { label: observation.promoLabel, qualified: false } : null,
    isDemo: true,
  };
}

export function commodityDto(commodity: Commodity) {
  return {
    id: commodity.id, name: commodity.name, description: commodity.description,
    nativeUnit: commodity.nativeUnit, currency: commodity.currency, nativeFrequency: commodity.frequency,
    fixtureResolution: 'monthly', sourceName: commodity.sourceName, sourceUrl: commodity.sourceUrl,
    qualificationStatus: commodity.status, relationship: commodity.relationship,
    lastIllustrativePeriod: commodity.data.at(-1)?.date ?? null, isDemo: true,
  };
}

export function comparisonData(contextIds: string[], productIds: string[]) {
  if (contextIds.length < 2 || contextIds.length > 15) throw new ApiError(400, 'INVALID_CONTEXT_COUNT', 'Sélectionnez entre 2 et 15 points de vente.');
  if (productIds.length < 1 || productIds.length > 200) throw new ApiError(400, 'INVALID_PRODUCT_COUNT', 'Sélectionnez entre 1 et 200 références.');
  if (new Set(contextIds).size !== contextIds.length || new Set(productIds).size !== productIds.length) throw new ApiError(400, 'DUPLICATE_SELECTION', 'Les contextes et références doivent être distincts.');
  const contexts = contextIds.map(requireStore);
  const references = productIds.map(requireProduct);
  if (references.some(product => product.mdd)) throw new ApiError(422, 'MDD_NOT_IDENTICAL', 'Les MDD sont des équivalents et ne peuvent pas entrer dans ce panier de références identiques.');
  const rows = references.map(product => ({ product, prices: contexts.map(store => getLatestObservation(product.id, store.id)) }));
  const common = rows.filter(row => row.prices.every(observation => observation && observation.technicalStatus === 'success' && observation.availability === 'available' && observation.priceMinor !== null && observation.regularPriceMinor !== null)
    && new Set(row.prices.map(observation => observation!.date.slice(0, 10))).size === 1
    && new Set(row.prices.map(observation => `${observation!.packQuantity}:${observation!.packUnit}:${observation!.quantityBasis ?? 'NET'}:${observation!.drainedQuantity ?? ''}`)).size === 1);
  return {
    mode: 'identical-national-references', priceRegime: 'regular-explicitly-provided',
    requestedReferences: references.length, commonReferences: common.length, complete: common.length === references.length,
    contexts: contexts.map((store, index) => ({ ...store, subtotalMinor: common.length ? common.reduce((sum, row) => sum + row.prices[index]!.regularPriceMinor!, 0) : null, currency: 'EUR' })),
    commonProductIds: common.map(row => row.product.id),
    excluded: rows.filter(row => !common.includes(row)).map(row => ({ productId: row.product.id, reason: 'missing-or-incomparable-observation' })),
    comparableDates: [...new Set(common.flatMap(row => row.prices.map(observation => observation!.date.slice(0, 10))))],
    isDemo: true,
  };
}

function meta(requestId: string) { return { ...datasetMeta, mode: getDataMode(), requestId, generatedAt: new Date().toISOString() }; }

export function apiSuccess(data: unknown, requestId: string, extra: Record<string, unknown> = {}, privateResponse = false): Response {
  return Response.json({ data, meta: { ...meta(requestId), ...extra }, isDemo: true }, { headers: { 'Cache-Control': privateResponse ? 'private, no-store' : 'public, max-age=60', 'X-Request-ID': requestId, 'X-Content-Type-Options': 'nosniff' } });
}

export function apiFailure(error: unknown, requestId = randomUUID()): Response {
  const known = error instanceof ApiError;
  return Response.json({ error: { code: known ? error.code : 'INTERNAL_ERROR', message: known ? error.message : 'La requête ne peut pas être traitée.', requestId }, meta: meta(requestId), isDemo: true }, { status: known ? error.status : 500, headers: { 'Cache-Control': 'private, no-store', 'X-Request-ID': requestId, 'X-Content-Type-Options': 'nosniff' } });
}

export function assertDemoMode(): void {
  const mode = getDataMode();
  if (mode === 'unsupported') throw new ApiError(503, 'INVALID_DATA_MODE', 'Le mode de données configuré n’est pas pris en charge.');
  if (mode !== 'demo') throw new ApiError(503, 'LIVE_DATA_NOT_READY', 'Ces anciennes API synthétiques ne sont pas reliées aux sources publiques. Consultez les fiches et relevés Open Food Facts / Open Prices sur le site. Aucune donnée simulée n’est servie en mode réel.');
}

export async function apiGet(handler: (requestId: string) => Response | Promise<Response>): Promise<Response> {
  const requestId = randomUUID();
  try { assertDemoMode(); return await handler(requestId); }
  catch (error) { return apiFailure(error, requestId); }
}

export function readonlyMutation(): Response {
  return apiFailure(new ApiError(503, 'AUTH_NOT_CONFIGURED', 'Les mutations sont désactivées. L’authentification administrative et la qualification doivent être terminées avant toute action réelle.'));
}
