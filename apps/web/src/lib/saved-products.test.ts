import { describe, expect, it, vi } from 'vitest';
import { parseSavedProducts, readSavedProducts, removeSavedProduct, sanitizeSavedProduct, SAVED_PRODUCTS_KEY, SAVED_PRODUCTS_LIMIT, SAVED_PRODUCTS_MAX_BYTES, serializeSavedProducts, toggleSavedProduct, writeSavedProducts, type SavedProduct } from './saved-products';

const product = (index = 0): SavedProduct => ({ code: String(3017620422000 + index), name: `Produit ${index}`, brands: 'Marque', imageUrl: 'https://images.openfoodfacts.org/images/products/301/762/042/2003/front_fr.1.200.jpg' });
const raw = (products: unknown[], version: unknown = 1) => JSON.stringify({ version, products });

describe('saved product identity validation', () => {
  it('accepts only string barcodes of supported lengths and preserves leading zeroes', () => {
    for (const code of ['00123456', '001234567890', '0012345678901', '00123456789012']) expect(sanitizeSavedProduct({ ...product(), code })?.code).toBe(code);
    for (const code of [12345678, '123456789', '12345678901', '123456789012345', '../12345678', ' 00123456', 'abcdefgh', '']) expect(sanitizeSavedProduct({ ...product(), code })).toBeNull();
  });

  it('copies identity fields only, discarding prices, formats, proof links and prototype-like properties', () => {
    const source = JSON.parse(raw([{ ...product(), priceMinor: 99, quantity: '130 g', observedAt: '2026-12-01', sourceUrl: 'https://attacker.invalid' }])).products[0];
    Object.defineProperty(source, '__proto__', { value: { infected: true }, enumerable: true });
    const sanitized = sanitizeSavedProduct(source);
    expect(sanitized).toEqual(product());
    expect(Object.keys(sanitized!)).toEqual(['code', 'name', 'brands', 'imageUrl']);
    expect(Object.getPrototypeOf(sanitized)).toBe(Object.prototype);
    const encoded = serializeSavedProducts([source]);
    for (const forbidden of ['priceMinor', 'quantity', 'observedAt', 'sourceUrl', 'infected']) expect(encoded).not.toContain(forbidden);
  });

  it('allows only bounded HTTPS images from the exact OFF image authority and product path', () => {
    expect(sanitizeSavedProduct(product())?.imageUrl).toBe(product().imageUrl);
    for (const imageUrl of [
      'http://images.openfoodfacts.org/images/products/x.jpg',
      'https://images.openfoodfacts.org.attacker.invalid/images/products/x.jpg',
      'https://attacker@images.openfoodfacts.org/images/products/x.jpg',
      'https://images.openfoodfacts.org:443/images/products/x.jpg',
      'https://images.openfoodfacts.org:444/images/products/x.jpg',
      'https://images.openfoodfacts.org/other/x.jpg',
      'https://images.openfoodfacts.org/images/products/../../other.jpg',
      'https://images.openfoodfacts.org/images/products/x.jpg#fragment',
      'https://images.openfoodfacts.org/images/products/x.jpg?query=\\',
      'data:image/png;base64,abc', 'javascript:alert(1)', '//images.openfoodfacts.org/images/products/x.jpg',
      `https://images.openfoodfacts.org/images/products/${'a'.repeat(2048)}.jpg`,
    ]) expect(sanitizeSavedProduct({ ...product(), imageUrl })?.imageUrl).toBeNull();
  });

  it('normalizes bounded plain text, replaces malformed Unicode and gives sparse identities a usable name', () => {
    expect(sanitizeSavedProduct({ code: product().code })).toEqual({ code: product().code, name: `Produit ${product().code}`, brands: '', imageUrl: null });
    const sanitized = sanitizeSavedProduct({ ...product(), name: '  A\u0000\n B   C  ', brands: '\ud800X' });
    expect(sanitized).toMatchObject({ name: 'A B C', brands: '\ufffdX' });
    expect(Array.from(sanitizeSavedProduct({ ...product(), name: 'x'.repeat(1000), brands: 'b'.repeat(1000) })!.name)).toHaveLength(160);
    expect(sanitizeSavedProduct({ ...product(), name: '<script>text only</script>' })?.name).toBe('<script>text only</script>');
  });
});

describe('versioned, bounded local product state', () => {
  it('roundtrips identities and differentiates empty, corrupt and unsupported storage without throwing', () => {
    expect(parseSavedProducts(serializeSavedProducts([product()]))).toMatchObject({ status: 'ok', products: [product()], canPersist: true, discardedCount: 0 });
    expect(parseSavedProducts(null)).toMatchObject({ status: 'empty', products: [], canPersist: true });
    expect(parseSavedProducts(raw([])).status).toBe('empty');
    for (const value of ['not json', '{}', 'null', '[]', '{"version":1,"products":{}}']) expect(parseSavedProducts(value)).toMatchObject({ status: 'invalid', products: [] });
    expect(parseSavedProducts(raw([product()], 2))).toMatchObject({ status: 'unsupported-version', products: [], canPersist: false });
  });

  it('deduplicates by code, caps imported state and reports discarded entries', () => {
    const products = Array.from({ length: 22 }, (_, index) => product(index));
    const result = parseSavedProducts(raw([null, product(), product(), ...products.slice(1)]));
    expect(result.products).toHaveLength(SAVED_PRODUCTS_LIMIT);
    expect(result.products.map(item => item.code)).toEqual(products.slice(0, 20).map(item => item.code));
    expect(result.discardedCount).toBe(4);
  });

  it('refuses oversized UTF-8 data and keeps even worst-case valid serialized identities under 64 KiB', () => {
    expect(parseSavedProducts('x'.repeat(SAVED_PRODUCTS_MAX_BYTES + 1))).toMatchObject({ status: 'invalid', canPersist: false });
    const byteHeavy = raw([{ ...product(), name: '\u754c'.repeat(24_000) }]);
    expect(byteHeavy.length).toBeLessThan(SAVED_PRODUCTS_MAX_BYTES);
    expect(parseSavedProducts(byteHeavy)).toMatchObject({ status: 'invalid', canPersist: false });
    const prefix = 'https://images.openfoodfacts.org/images/products/';
    const worst = Array.from({ length: 20 }, (_, index) => ({ ...product(index), name: '\u{1f642}'.repeat(160), brands: '\u{1f642}'.repeat(120), imageUrl: prefix + 'a'.repeat(2048 - prefix.length) }));
    const encoded = serializeSavedProducts(worst);
    expect(new TextEncoder().encode(encoded).byteLength).toBeLessThanOrEqual(SAVED_PRODUCTS_MAX_BYTES);
    expect(parseSavedProducts(encoded).products).toHaveLength(20);
  });

  it('refuses a twenty-first addition without evicting any saved identity and still permits removal at capacity', () => {
    const products = Array.from({ length: 20 }, (_, index) => product(index));
    const before = JSON.stringify(products);
    expect(toggleSavedProduct(products, product(20))).toMatchObject({ status: 'limit', changed: false, products });
    const removed = toggleSavedProduct(products, product(4));
    expect(removed).toMatchObject({ status: 'removed', changed: true });
    expect(removed.products).toHaveLength(19);
    expect(removed.products.some(item => item.code === product(4).code)).toBe(false);
    expect(JSON.stringify(products)).toBe(before);
    expect(removeSavedProduct(products, product(4).code)).toHaveLength(19);
    expect(toggleSavedProduct([], product())).toMatchObject({ status: 'added', changed: true, products: [product()] });
    expect(toggleSavedProduct(products, { code: '../bad' })).toMatchObject({ status: 'invalid', changed: false, products });
  });
});

describe('injected storage adapters', () => {
  it('reads and writes the versioned key only and persists an explicit identity allowlist', () => {
    let value: string | null = null;
    const storage = { getItem: vi.fn((key: string) => { expect(key).toBe(SAVED_PRODUCTS_KEY); return value; }), setItem: vi.fn((key: string, next: string) => { expect(key).toBe(SAVED_PRODUCTS_KEY); value = next; }) };
    expect(readSavedProducts(storage).status).toBe('empty');
    expect(writeSavedProducts(storage, [product()])).toEqual({ status: 'saved', ok: true });
    expect(readSavedProducts(storage).products).toEqual([product()]);
    expect(JSON.parse(value!)).toEqual({ version: 1, products: [product()] });
  });

  it('returns a nonblocking result for unavailable storage, security errors and exceeded quotas', () => {
    expect(readSavedProducts()).toMatchObject({ status: 'unavailable', canPersist: false });
    expect(writeSavedProducts(undefined, [product()])).toEqual({ status: 'unavailable', ok: false });
    const getDenied = { getItem: () => { throw new Error('SecurityError'); }, setItem: vi.fn() };
    expect(readSavedProducts(getDenied).status).toBe('unavailable');
    expect(writeSavedProducts(getDenied, [product()]).ok).toBe(false);
    expect(getDenied.setItem).not.toHaveBeenCalled();
    const quotaDenied = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
    expect(writeSavedProducts(quotaDenied, [product()])).toEqual({ status: 'unavailable', ok: false });
  });

  it('rechecks the stored version before writing and preserves unknown or oversized data', () => {
    const future = raw([{ ...product(), futureField: true }], 2);
    const storage = { getItem: vi.fn(() => future), setItem: vi.fn() };
    expect(writeSavedProducts(storage, [product(1)])).toEqual({ status: 'unsupported-version', ok: false });
    expect(storage.setItem).not.toHaveBeenCalled();
    const oversized = { getItem: () => 'x'.repeat(SAVED_PRODUCTS_MAX_BYTES + 1), setItem: vi.fn() };
    expect(writeSavedProducts(oversized, [])).toEqual({ status: 'unavailable', ok: false });
    expect(oversized.setItem).not.toHaveBeenCalled();
  });

  it('is usable in the Node SSR environment without window or localStorage globals', () => {
    expect(typeof window).toBe('undefined');
    expect(parseSavedProducts(serializeSavedProducts([product()])).products).toEqual([product()]);
    expect(readSavedProducts()).toMatchObject({ status: 'unavailable' });
  });
});
