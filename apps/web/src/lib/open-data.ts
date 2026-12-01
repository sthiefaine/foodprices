/** Server readers for public sources. Client components import open-data-types only. */
import type { CitySlug } from '@foodprices/data';
import { publicAreas } from './open-data-types';
import type { LocalPriceItem, ObservedPrice, PublicDataSource, PublicProduct, SearchResult } from './open-data-types';
export type { LocalPriceItem, ObservedPrice, PublicProduct, SearchResult } from './open-data-types';

const OFF = 'https://world.openfoodfacts.org';
const SEARCH = 'https://search.openfoodfacts.org';
const PRICES = 'https://prices.openfoodfacts.org';
const PAGE_SIZE = 12;
const HISTORY_PAGE_LIMIT = 3;
const MINUTE = 60_000;
const PRODUCT_FIELDS = 'code,product_name,product_name_fr,brands,quantity,image_front_small_url,image_front_url,ingredients_text,ingredients_text_fr,last_modified_t';
const FOOD_SHOPS = new Set(['supermarket', 'convenience', 'grocery', 'organic', 'health_food', 'bakery', 'greengrocer', 'butcher', 'cheese', 'deli', 'farm', 'food', 'general', 'wholesale', 'seafood', 'frozen_food']);
type RecordValue = Record<string, unknown>;
type Route = 'off-product' | 'off-search' | 'openprices';
type FetchResult = { status: 'ok'; body: unknown; notFound: boolean } | { status: 'unavailable' | 'rate-limited'; retryAfterSeconds?: number };

interface ReaderOptions {
  fetchImpl?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
  maxResponseBytes?: number;
  maxCacheEntries?: number;
  userAgent?: string;
}

function record(value: unknown): RecordValue { return value && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {}; }
function text(value: unknown, limit = 250): string | null {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
  return clean ? clean.slice(0, limit) : null;
}
function barcode(value: unknown): string | null { return typeof value === 'string' && /^(?:\d{8}|\d{12,14})$/.test(value) ? value : null; }
function pageNumber(value: number): number { return Number.isSafeInteger(value) && value >= 1 ? Math.min(value, 50) : 1; }
function positiveId(value: unknown): number | null { return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null; }
function todayInFrance(now: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
}
function dateOnly(value: unknown, now: number): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value <= todayInFrance(now) ? value : null;
}
function updatedAt(value: unknown, now: number): string | null {
  const stamp = typeof value === 'number' ? value * 1000 : typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(stamp) && stamp > 0 && stamp <= now + 86_400_000 ? new Date(stamp).toISOString() : null;
}
function imageUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'images.openfoodfacts.org' && !url.port && !url.username && !url.password && !url.hash && url.pathname.startsWith('/images/products/') ? url.toString() : null;
  } catch { return null; }
}
function selectedFrontImage(value: unknown, depth = 0): string | null {
  if (depth > 4) return null;
  const direct = imageUrl(value);
  if (direct) return direct;
  const item = record(value);
  for (const key of ['fr', 'small', 'display', 'en', 'url']) {
    if (item[key]) { const found = selectedFrontImage(item[key], depth + 1); if (found) return found; }
  }
  return null;
}
function brands(value: unknown): string {
  if (Array.isArray(value)) return value.slice(0, 8).map((entry) => text(entry)?.replace(/^(?:xx|en|fr):/, '') ?? '').filter(Boolean).join(', ').slice(0, 250);
  return text(value) ?? '';
}
function product(value: unknown, source: PublicDataSource, now: number, expectedCode?: string): PublicProduct | null {
  const item = record(value), code = barcode(item.code);
  if (!code || (expectedCode && code !== expectedCode) || (source === 'openprices' && item.source !== 'off')) return null;
  const selected = record(record(item.images).selected);
  const selectedImages = record(item.selected_images);
  return {
    code,
    name: text(item.product_name_fr) ?? text(item.product_name) ?? `Produit ${code}`,
    brands: brands(item.brands),
    quantityLabel: text(item.quantity, 120),
    imageUrl: imageUrl(item.image_front_small_url) ?? imageUrl(item.image_front_url) ?? imageUrl(item.image_url) ?? selectedFrontImage(selected.front) ?? selectedFrontImage(selectedImages.front),
    ingredientsText: text(item.ingredients_text_fr, 8000) ?? text(item.ingredients_text, 8000),
    sourceUrl: `${OFF}/product/${code}`,
    updatedAt: source === 'openfoodfacts' ? updatedAt(item.last_modified_t, now) : null,
    metadataSource: source,
  };
}
function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
  const clamped = Math.max(0, Math.min(1, a));
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(clamped), Math.sqrt(1 - clamped));
}
function observedPrice(value: unknown, city: CitySlug, now: number, expectedCode?: string): ObservedPrice | null {
  const item = record(value), location = record(item.location), proof = record(item.proof);
  const code = barcode(item.product_code), id = positiveId(item.id), date = dateOnly(item.date, now);
  const area = publicAreas[city], nestedProduct = record(item.product), nestedCode = nestedProduct.code;
  if (!area || !id || !code || !date || item.type !== 'PRODUCT' || item.currency !== 'EUR' || item.duplicate_of != null) return null;
  if ((expectedCode && code !== expectedCode) || (nestedCode != null && nestedCode !== code)) return null;
  if (nestedProduct.source != null && nestedProduct.source !== 'off') return null;
  const amount = typeof item.price === 'number' ? item.price : typeof item.price === 'string' && /^\d+(?:\.\d{1,2})?$/.test(item.price) ? Number(item.price) : NaN;
  const minor = Math.round(amount * 100);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(minor) || minor > 100_000_000 || Math.abs(amount * 100 - minor) > .00001) return null;
  if (!positiveId(item.location_id) || location.id !== item.location_id) return null;
  if (location.type !== 'OSM' || typeof location.osm_address_country_code !== 'string' || location.osm_address_country_code.toLowerCase() !== 'fr' || location.osm_tag_key !== 'shop' || !FOOD_SHOPS.has(String(location.osm_tag_value))) return null;
  const lat = location.osm_lat, lon = location.osm_lon;
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || distanceKm(area.lat, area.lon, lat, lon) > area.radiusKm) return null;
  const proofId = positiveId(proof.id ?? item.proof_id);
  if (proof.draft === true || (proof.location_id != null && proof.location_id !== item.location_id)) return null;
  if (proof.id != null && item.proof_id != null && proof.id !== item.proof_id) return null;
  if (proof.date != null && (!dateOnly(proof.date, now) || proof.date !== date)) return null;
  if (proof.currency != null && proof.currency !== 'EUR') return null;
  return {
    id, productCode: code, priceMinor: minor, currency: 'EUR', date,
    pricePer: item.price_per === 'UNIT' ? 'pack' : item.price_per === 'KILOGRAM' ? 'kg' : item.price_per === 'LITER' ? 'L' : 'unknown',
    location: { id: item.location_id as number, name: text(location.osm_name) ?? 'Point de vente déclaré', city: text(location.osm_address_city, 120), lat, lon },
    sourceUrl: `${PRICES}/prices/${id}`,
    proofUrl: proofId ? `${PRICES}/proofs/${proofId}` : null,
    discount: item.price_is_discounted === true,
    discountKnown: typeof item.price_is_discounted === 'boolean',
  };
}

async function boundedJson(response: Response, maxBytes: number): Promise<unknown> {
  const type = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!type || !(type === 'application/json' || type.endsWith('+json'))) throw new Error('Unexpected public response');
  const length = Number(response.headers.get('content-length'));
  if (Number.isFinite(length) && length > maxBytes) throw new Error('Public response too large');
  if (!response.body) throw new Error('Empty public response');
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); throw new Error('Public response too large'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

/** Injectable transport and clock make data integrity checks independent of provider uptime. */
export function createOpenDataClient(options: ReaderOptions = {}) {
  const transport = options.fetchImpl ?? fetch, now = options.now ?? Date.now;
  const timeoutMs = options.timeoutMs ?? 7000, maxBytes = options.maxResponseBytes ?? 1_000_000, capacity = options.maxCacheEntries ?? 128;
  if (!Number.isFinite(timeoutMs) || timeoutMs < 1 || timeoutMs > 15_000 || !Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 5_000_000 || !Number.isSafeInteger(capacity) || capacity < 1 || capacity > 1000) throw new TypeError('Invalid public-reader bounds');
  const cache = new Map<string, { until: number; value: SearchResult<unknown> }>();
  const inflight = new Map<string, Promise<SearchResult<unknown>>>();
  const quota: Record<Route, number[]> = { 'off-product': [], 'off-search': [], openprices: [] };
  const cooldown: Partial<Record<Route, number>> = {};
  const userAgent = options.userAgent ?? 'foodprices/0.1 (https://github.com/sthiefaine/foodprices)';
  const envelope = <T>(source: PublicDataSource, status: SearchResult<T>['status'], items: T[] = [], extra: Partial<SearchResult<T>> = {}): SearchResult<T> => ({ status, items, hasMore: false, source, checkedAt: new Date(now()).toISOString(), ...extra });

  async function cached<T>(key: string, ttl: number, load: () => Promise<SearchResult<T>>): Promise<SearchResult<T>> {
    const stored = cache.get(key);
    if (stored && stored.until > now()) return structuredClone(stored.value) as SearchResult<T>;
    if (stored) cache.delete(key);
    const pending = inflight.get(key);
    if (pending) return pending.then((value) => structuredClone(value)) as Promise<SearchResult<T>>;
    const task = load().then((result) => {
      while (cache.size >= capacity) cache.delete(cache.keys().next().value!);
      cache.set(key, { until: now() + (result.status === 'ok' && !result.partial ? ttl : 30_000), value: structuredClone(result) });
      return result;
    }).finally(() => { inflight.delete(key); });
    inflight.set(key, task as Promise<SearchResult<unknown>>);
    return task.then((value) => structuredClone(value));
  }

  async function request(url: URL, route: Route, deadline: number): Promise<FetchResult> {
    if (![OFF, SEARCH, PRICES].includes(url.origin) || url.username || url.password) return { status: 'unavailable' };
    const stamp = now();
    quota[route] = quota[route].filter((time) => time > stamp - MINUTE);
    const limit = route === 'off-search' ? 6 : route === 'off-product' ? 10 : 24;
    const retryAt = Math.max(cooldown[route] ?? 0, quota[route].length >= limit ? quota[route][0]! + MINUTE : 0);
    if (retryAt > stamp) return { status: 'rate-limited', retryAfterSeconds: Math.ceil((retryAt - stamp) / 1000) };
    if (deadline <= stamp) return { status: 'unavailable' };
    quota[route].push(stamp);
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        (async (): Promise<FetchResult> => {
          const response = await transport(url, { method: 'GET', headers: { Accept: 'application/json', 'User-Agent': userAgent }, credentials: 'omit', cache: 'no-store', redirect: 'error', signal: controller.signal });
          if (response.redirected) return { status: 'unavailable' };
          if (response.status === 429) {
            const retry = response.headers.get('retry-after');
            const delay = retry && /^\d+$/.test(retry) ? Number(retry) * 1000 : retry ? Date.parse(retry) - now() : MINUTE;
            cooldown[route] = now() + Math.min(86_400_000, Math.max(MINUTE, Number.isFinite(delay) ? delay : MINUTE));
            return { status: 'rate-limited', retryAfterSeconds: Math.ceil((cooldown[route]! - now()) / 1000) };
          }
          if (response.status === 404 && route === 'off-product') return { status: 'ok', body: null, notFound: true };
          if (!response.ok) return { status: 'unavailable' };
          return { status: 'ok', body: await boundedJson(response, maxBytes), notFound: false };
        })(),
        new Promise<FetchResult>((resolve) => { timer = setTimeout(() => { controller.abort(); resolve({ status: 'unavailable' }); }, Math.max(1, Math.min(5000, deadline - stamp))); }),
      ]);
    } catch { return { status: 'unavailable' }; }
    finally { if (timer) clearTimeout(timer); }
  }

  async function getPublicProduct(code: string): Promise<SearchResult<PublicProduct>> {
    if (!barcode(code)) return envelope('openfoodfacts', 'ok');
    return cached(`product:${code}`, 24 * 60 * MINUTE, async () => {
      const url = new URL(`/api/v3/product/${code}`, OFF); url.searchParams.set('fields', PRODUCT_FIELDS);
      const response = await request(url, 'off-product', now() + timeoutMs);
      if (response.status !== 'ok') return envelope('openfoodfacts', response.status, [], response);
      if (response.notFound) return envelope('openfoodfacts', 'ok');
      const item = product(record(response.body).product, 'openfoodfacts', now(), code);
      return item ? envelope('openfoodfacts', 'ok', [item]) : envelope('openfoodfacts', 'unavailable');
    });
  }

  async function searchPublicProducts(query: string, page = 1): Promise<SearchResult<PublicProduct>> {
    const q = text(query, 80), currentPage = pageNumber(page);
    if (!q) return envelope('openfoodfacts', 'ok');
    if (barcode(q)) return getPublicProduct(q);
    return cached(`search:${q.toLocaleLowerCase('fr')}:${currentPage}`, 15 * MINUTE, async () => {
      const deadline = now() + timeoutMs;
      const url = new URL('/search', SEARCH);
      url.search = new URLSearchParams({ q, page: String(currentPage), page_size: String(PAGE_SIZE), fields: 'code,product_name,product_name_fr,brands,quantity,image_url,images,selected_images,last_modified_t' }).toString();
      const response = await request(url, 'off-search', deadline);
      if (response.status === 'rate-limited') return envelope('openfoodfacts', response.status, [], response);
      const body = response.status === 'ok' ? record(response.body) : {};
      if (Array.isArray(body.hits) && body.timed_out !== true) {
        const items = body.hits.slice(0, PAGE_SIZE).flatMap((hit) => { const item = product(hit, 'openfoodfacts', now()); return item ? [item] : []; });
        return envelope('openfoodfacts', 'ok', items, { hasMore: typeof body.page_count === 'number' && currentPage < body.page_count });
      }
      // The public Open Prices catalogue is an explicit, source-labelled fallback.
      const fallbackUrl = new URL('/api/v1/products', PRICES);
      fallbackUrl.search = new URLSearchParams({ product_name__like: q, source: 'off', price_count__gte: '1', size: String(PAGE_SIZE), page: String(currentPage) }).toString();
      const fallback = await request(fallbackUrl, 'openprices', deadline);
      if (fallback.status !== 'ok') return envelope('openprices', fallback.status, [], fallback);
      const alternative = record(fallback.body);
      if (!Array.isArray(alternative.items)) return envelope('openprices', 'unavailable');
      return envelope('openprices', 'ok', alternative.items.slice(0, PAGE_SIZE).flatMap((hit) => { const item = product(hit, 'openprices', now()); return item ? [item] : []; }), { hasMore: typeof alternative.pages === 'number' && currentPage < alternative.pages });
    });
  }

  function priceRequest(city: CitySlug, page: number, code?: string) {
    const area = publicAreas[city], today = todayInFrance(now()), sinceDate = new Date(`${today}T00:00:00Z`);
    sinceDate.setUTCFullYear(sinceDate.getUTCFullYear() - 1);
    const since = sinceDate.toISOString().slice(0, 10);
    const url = new URL('/api/v1/prices', PRICES);
    url.search = new URLSearchParams({ lat: String(area.lat), lon: String(area.lon), radius_km: String(area.radiusKm), currency: 'EUR', date__gte: since, date__lte: today, size: String(PAGE_SIZE), page: String(page), order_by: '-date', ...(code ? { product_code: code } : {}) }).toString();
    return { url, since };
  }

  async function localPrices(city: CitySlug, page: number, code?: string): Promise<SearchResult<LocalPriceItem>> {
    if (!Object.hasOwn(publicAreas, city)) return envelope('openprices', 'unavailable');
    const currentPage = pageNumber(page), { url, since } = priceRequest(city, currentPage, code);
    return cached(`prices:${city}:${currentPage}:${code ?? ''}:${since}`, 10 * MINUTE, async () => {
      const response = await request(url, 'openprices', now() + timeoutMs);
      if (response.status !== 'ok') return envelope('openprices', response.status, [], { ...response, since });
      const body = record(response.body);
      if (!Array.isArray(body.items)) return envelope('openprices', 'unavailable', [], { since });
      const raw = body.items.slice(0, PAGE_SIZE), seen = new Set<number>();
      const items = raw.flatMap((entry) => {
        const price = observedPrice(entry, city, now(), code);
        if (!price || seen.has(price.id) || price.date < since) return [];
        seen.add(price.id);
        return [{ price, product: product(record(entry).product, 'openprices', now(), price.productCode) }];
      });
      items.sort((a, b) => b.price.date.localeCompare(a.price.date));
      return envelope('openprices', 'ok', items, { hasMore: typeof body.pages === 'number' && currentPage < body.pages, rejectedCount: raw.length - items.length, since });
    });
  }

  async function getObservedPrices(code: string, city: CitySlug): Promise<SearchResult<ObservedPrice>> {
    if (!barcode(code)) return envelope('openprices', 'ok');
    const result = await localPrices(city, 1, code);
    return { ...result, items: result.items.map((entry) => entry.price) };
  }

  /** A bounded, contributory history, not a continuous price monitor or a complete archive. */
  async function getObservedPriceHistory(code: string, city: CitySlug): Promise<SearchResult<ObservedPrice>> {
    if (!barcode(code)) return envelope('openprices', 'ok');
    if (!Object.hasOwn(publicAreas, city)) return envelope('openprices', 'unavailable');
    const { url: firstUrl, since } = priceRequest(city, 1, code);
    return cached(`history:${city}:${code}:${since}`, 10 * MINUTE, async () => {
      const deadline = now() + timeoutMs;
      const items: ObservedPrice[] = [], seen = new Set<number>();
      let rejectedCount = 0, hasMore = false;
      for (let page = 1; page <= HISTORY_PAGE_LIMIT; page++) {
        const url = new URL(firstUrl);
        url.searchParams.set('page', String(page));
        const response = await request(url, 'openprices', deadline);
        if (response.status !== 'ok') {
          return envelope('openprices', items.length ? 'ok' : response.status, items.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id), {
            since, rejectedCount, hasMore: true, partial: true, retryAfterSeconds: response.retryAfterSeconds,
          });
        }
        const body = record(response.body);
        if (!Array.isArray(body.items)) {
          return envelope('openprices', items.length ? 'ok' : 'unavailable', items.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id), { since, rejectedCount, hasMore: true, partial: true });
        }
        const raw = body.items.slice(0, PAGE_SIZE);
        for (const entry of raw) {
          const price = observedPrice(entry, city, now(), code);
          if (!price || seen.has(price.id) || price.date < since) { rejectedCount++; continue; }
          seen.add(price.id);
          items.push(price);
        }
        // Missing pagination metadata must not turn a selection into a complete history.
        const pages = typeof body.pages === 'number' && Number.isSafeInteger(body.pages) && body.pages >= 0 && (body.pages > 0 || raw.length === 0) ? body.pages : null;
        if (pages === null || body.items.length > PAGE_SIZE) {
          return envelope('openprices', 'ok', items.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id), { since, rejectedCount, hasMore: true, partial: true });
        }
        hasMore = page < pages;
        if (!hasMore) break;
      }
      return envelope('openprices', 'ok', items.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id), { since, rejectedCount, hasMore, partial: hasMore });
    });
  }

  return { searchPublicProducts, getPublicProduct, getObservedPrices, getObservedPriceHistory, getLocalPrices: (city: CitySlug, page = 1) => localPrices(city, page) };
}

const publicReader = createOpenDataClient();
export const searchPublicProducts = publicReader.searchPublicProducts;
export const getPublicProduct = publicReader.getPublicProduct;
export const getObservedPrices = publicReader.getObservedPrices;
export const getObservedPriceHistory = publicReader.getObservedPriceHistory;
export const getLocalPrices = publicReader.getLocalPrices;
