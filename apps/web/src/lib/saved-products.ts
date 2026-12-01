/** Local product identities only. No prices, historical quantities, observations or source proofs are persisted. */
export const SAVED_PRODUCTS_KEY = 'foodprices.saved-products.v1';
export const SAVED_PRODUCTS_LIMIT = 20;
export const SAVED_PRODUCTS_MAX_BYTES = 64 * 1024;

export interface SavedProduct {
  code: string;
  name: string;
  brands: string;
  imageUrl: string | null;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ReadResult {
  status: 'ok' | 'empty' | 'invalid' | 'unsupported-version' | 'unavailable';
  products: SavedProduct[];
  canPersist: boolean;
  discardedCount: number;
}

export interface MutationResult {
  status: 'added' | 'removed' | 'limit' | 'invalid';
  products: SavedProduct[];
  changed: boolean;
}

export interface WriteResult {
  status: 'saved' | 'unsupported-version' | 'unavailable';
  ok: boolean;
}

function validCode(value: unknown): value is string {
  return typeof value === 'string' && /^(?:\d{8}|\d{12,14})$/.test(value);
}

function cleanText(value: unknown, limit: number): string {
  if (typeof value !== 'string') return '';
  const clean = value.slice(0, 1024).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  // Keep valid Unicode pairs, replacing isolated surrogates so serialization remains byte-bounded.
  return Array.from(clean, part => part.length === 1 && part.charCodeAt(0) >= 0xd800 && part.charCodeAt(0) <= 0xdfff ? '\ufffd' : part).slice(0, limit).join('');
}

function safeImage(value: unknown): string | null {
  // Raw backslashes are noncanonical in HTTP URLs and can double the JSON byte cost.
  if (typeof value !== 'string' || value.length > 2048 || value.includes('\\')) return null;
  try {
    const url = new URL(value);
    const authority = /^https:\/\/([^/?#]+)/i.exec(value)?.[1];
    return authority?.toLowerCase() === 'images.openfoodfacts.org' && url.protocol === 'https:' && url.hostname === 'images.openfoodfacts.org' && !url.username && !url.password && !url.port && !url.hash && url.pathname.startsWith('/images/products/') && url.href.length <= 2048 ? url.href : null;
  } catch { return null; }
}

/** Copy an explicit allowlist, treating storage and button payloads alike as untrusted. */
export function sanitizeSavedProduct(value: unknown): SavedProduct | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  try {
    const item = value as Record<string, unknown>;
    if (!validCode(item.code)) return null;
    return {
      code: item.code,
      // These bounds permit twenty identities and official image URLs within the 64 KiB JSON budget.
      name: cleanText(item.name, 160) || `Produit ${item.code}`,
      brands: cleanText(item.brands, 120),
      imageUrl: safeImage(item.imageUrl),
    };
  } catch { return null; }
}

function normalizeProducts(values: readonly unknown[]): { products: SavedProduct[]; discardedCount: number } {
  const products: SavedProduct[] = [], seen = new Set<string>();
  let discardedCount = 0;
  for (const value of values) {
    const item = sanitizeSavedProduct(value);
    if (!item || seen.has(item.code) || products.length === SAVED_PRODUCTS_LIMIT) { discardedCount++; continue; }
    seen.add(item.code);
    products.push(item);
  }
  return { products, discardedCount };
}

function readResult(status: ReadResult['status'], products: SavedProduct[] = [], canPersist = true, discardedCount = 0): ReadResult {
  return { status, products, canPersist, discardedCount };
}

/** Parse without browser globals and without migrating or overwriting unfamiliar formats. */
export function parseSavedProducts(raw: string | null): ReadResult {
  if (raw === null) return readResult('empty');
  if (typeof raw !== 'string') return readResult('invalid');
  // An oversized document may belong to another version. Preserve it until the user can inspect it.
  if (raw.length > SAVED_PRODUCTS_MAX_BYTES || new TextEncoder().encode(raw).byteLength > SAVED_PRODUCTS_MAX_BYTES) return readResult('invalid', [], false);
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return readResult('invalid');
    const item = data as Record<string, unknown>;
    if (!Object.hasOwn(item, 'version')) return readResult('invalid');
    if (item.version !== 1) return readResult('unsupported-version', [], false);
    if (!Array.isArray(item.products)) return readResult('invalid');
    const normalized = normalizeProducts(item.products);
    return readResult(normalized.products.length ? 'ok' : normalized.discardedCount ? 'invalid' : 'empty', normalized.products, true, normalized.discardedCount);
  } catch { return readResult('invalid'); }
}

/** Serialize only normalized identities; an accidentally passed live price object cannot leak its fields. */
export function serializeSavedProducts(products: readonly SavedProduct[]): string {
  return JSON.stringify({ version: 1, products: normalizeProducts(products).products });
}

/** Adding a twenty-first product is refused; existing saved products are never silently evicted. */
export function toggleSavedProduct(products: readonly SavedProduct[], candidate: unknown): MutationResult {
  const normalized = normalizeProducts(products).products;
  const item = sanitizeSavedProduct(candidate);
  if (!item) return { status: 'invalid', products: normalized, changed: false };
  if (normalized.some(product => product.code === item.code)) return { status: 'removed', products: normalized.filter(product => product.code !== item.code), changed: true };
  if (normalized.length === SAVED_PRODUCTS_LIMIT) return { status: 'limit', products: normalized, changed: false };
  return { status: 'added', products: [item, ...normalized], changed: true };
}

export function removeSavedProduct(products: readonly SavedProduct[], code: string): SavedProduct[] {
  return normalizeProducts(products).products.filter(product => product.code !== code);
}

/** Storage is injected. Importing this module never touches window, document or localStorage. */
export function readSavedProducts(storage?: StorageLike): ReadResult {
  if (!storage) return readResult('unavailable', [], false);
  try { return parseSavedProducts(storage.getItem(SAVED_PRODUCTS_KEY)); }
  catch { return readResult('unavailable', [], false); }
}

/** Recheck the version before writing, including changes made by another tab. */
export function writeSavedProducts(storage: StorageLike | undefined, products: readonly SavedProduct[]): WriteResult {
  if (!storage) return { status: 'unavailable', ok: false };
  const current = readSavedProducts(storage);
  if (current.status === 'unsupported-version') return { status: 'unsupported-version', ok: false };
  if (!current.canPersist) return { status: 'unavailable', ok: false };
  try {
    storage.setItem(SAVED_PRODUCTS_KEY, serializeSavedProducts(products));
    return { status: 'saved', ok: true };
  } catch { return { status: 'unavailable', ok: false }; }
}
