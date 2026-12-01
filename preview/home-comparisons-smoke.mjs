import { build } from 'esbuild';
import { strict as assert } from 'node:assert';
import { JSDOM, VirtualConsole } from 'jsdom';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
// Isolated test fixtures: never exported to preview/build or a public route.
const place = { id: 1, name: 'Magasin de test Lille', city: 'Lille', lat: 50.63, lon: 3.06 };
const price = (id, patch = {}) => ({ id, productCode: '8000000000101', priceMinor: 200, currency: 'EUR', date: '2026-10-01', pricePer: 'pack', location: place, sourceUrl: `https://prices.openfoodfacts.org/prices/${id}`, proofUrl: null, discount: false, discountKnown: true, ...patch });
const empty = basis => ({ basis, state: 'empty', first: null, last: null, groupKey: null, changePercent: null, receivedCount: 0 });
const pair = (basis, first, last) => ({ basis, state: 'comparison', first, last, groupKey: `fixture-${basis}`, changePercent: (last.priceMinor - first.priceMinor) / first.priceMinor * 100, receivedCount: 2 });
const single = (basis, last) => ({ ...empty(basis), state: 'single', last, receivedCount: 1 });
const cardFixture = (code, label, variants = {}, patch = {}) => ({ code, category: 'Catégorie de test', label, defaultBasis: 'kg', product: null, productStatus: 'ok', historyStatus: 'ok',
  byBasis: { kg: empty('kg'), L: empty('L'), pack: empty('pack'), unknown: empty('unknown'), ...variants },
  coverage: { checkedAt: '2026-12-01T10:00:00Z', since: '2025-12-01', partial: true, rejectedCount: 2, receivedCount: Object.values(variants).reduce((sum, item) => sum + item.receivedCount, 0) }, ...patch });
const code = '8000000000101';
const cards = [
  cardFixture(code, 'Produit de test', { kg: pair('kg', price(1, { pricePer: 'kg', priceMinor: 900 }), price(2, { date: '2026-11-01', pricePer: 'kg', priceMinor: 990 })), pack: pair('pack', price(4), price(5, { date: '2026-11-01', priceMinor: 250 })) }),
  cardFixture('8000000000102', 'Base inconnue de test', { unknown: single('unknown', price(3, { productCode: '8000000000102', pricePer: 'unknown', discountKnown: false })) }),
  cardFixture('8000000000103', 'Source indisponible de test', {}, { historyStatus: 'unavailable' }),
  cardFixture('8000000000104', 'Paquet seulement de test', { pack: single('pack', price(7, { productCode: '8000000000104', priceMinor: 345 })) }, { product: { code: '8000000000104', name: 'Paquet seulement de test', quantityLabel: '500 g', brands: 'Fixture', imageUrl: null, sourceUrl: 'https://world.openfoodfacts.org/product/8000000000104', metadataSource: 'openfoodfacts', ingredientsText: null, updatedAt: null } }),
  cardFixture('8000000000105', 'Boisson de test', { L: single('L', price(8, { productCode: '8000000000105', pricePer: 'L', priceMinor: 150 })) }, { defaultBasis: 'L' }),
];
const compiled = await build({
  absWorkingDir: root,
  stdin: { contents: `import {hydrateRoot} from 'react-dom/client';import {renderToString} from 'react-dom/server';import {createElement as h} from 'react';import {HomeComparisons} from './apps/web/src/components/home-comparisons';const node=h('main',null,h(HomeComparisons,{cards:${JSON.stringify(cards)},city:'lille',cityLabel:'Lille'}));const root=document.getElementById('root');root.innerHTML=renderToString(node);hydrateRoot(root,node,{onRecoverableError(error){console.error(error.message);}});`, resolveDir: root, sourcefile: 'home-comparisons-smoke-entry.tsx' },
  bundle: true, write: false, outfile: 'home-comparisons-smoke.js', format: 'iife', platform: 'browser', jsx: 'automatic', tsconfig: 'tsconfig.base.json',
  loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{ name: 'test-link', setup(api) { api.onResolve({ filter: /^next\/link$/ }, () => ({ path: fileURLToPath(new URL('./src/link.tsx', import.meta.url)) })); } }],
});
const errors = [], channels = [], virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', error => errors.push(error.message));
virtualConsole.on('error', error => errors.push(String(error)));
const html = `<!doctype html><div id="root"></div><script>${compiled.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`;
const dom = new JSDOM(html, { url: 'https://foodprices.test/?ville=lille', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole, beforeParse(window) {
  window.TextEncoder = TextEncoder; window.TextDecoder = TextDecoder; window.ReadableStream = ReadableStream;
  window.MessageChannel = class extends MessageChannel { constructor() { super(); channels.push(this); } };
  window.fetch = () => { throw new Error('No network is permitted in homepage fixture tests'); };
} });
const { window } = dom, doc = window.document;
let checks = 0;
async function until(condition, label) { const start = Date.now(); while (!condition()) { if (Date.now() - start > 4000) throw new Error(`Accueil : ${label}; ${JSON.stringify(errors)}`); await new Promise(resolve => setTimeout(resolve, 10)); } checks++; }
const reference = () => doc.querySelector('[data-home-reference]');
const card = code => doc.querySelector(`[data-home-product="${code}"]`);
const button = (label, scope = doc) => [...scope.querySelectorAll('button')].find(item => item.childNodes[0]?.textContent === label);
await until(() => Boolean(reference()) && doc.querySelectorAll('[data-home-product]').length === 5, 'rendu et hydratation des cartes compactes');
await new Promise(resolve => setTimeout(resolve, 30));
assert.equal(doc.querySelectorAll('[data-home-reference]').length, 1); checks++;
const referenceCard = reference().closest('article');
assert.equal(reference().getAttribute('role'), 'img'); checks++;
const titleId = reference().getAttribute('aria-labelledby').split(' ')[0];
assert.ok(doc.getElementById(titleId)?.textContent.includes('Lay’s')); checks++;
assert.equal(reference().getAttribute('data-measure'), 'kilo'); checks++;
assert.equal(button('€/kg', referenceCard).getAttribute('aria-pressed'), 'true'); checks++;
assert.equal(reference().querySelectorAll('polyline').length, 2); checks++;
const initialLine = reference().querySelector('polyline').getAttribute('points');
button('Paquet', referenceCard).click();
await until(() => reference().getAttribute('data-measure') === 'paquet', 'passage explicite de la référence au paquet');
assert.notEqual(reference().querySelector('polyline').getAttribute('points'), initialLine); checks++;
button('Barres', referenceCard).click();
await until(() => reference().getAttribute('data-view') === 'barres', 'barres de référence');
assert.equal(reference().querySelectorAll('polyline').length, 0); checks++;
assert.equal(reference().querySelectorAll('rect').length, 2); checks++;
const packBar = reference().querySelector('rect').getAttribute('y');
button('€/kg', referenceCard).click();
await until(() => reference().getAttribute('data-measure') === 'kilo', 'retour au prix au kilo');
assert.notEqual(reference().querySelector('rect').getAttribute('y'), packBar); checks++;
assert.ok([...referenceCard.querySelectorAll('a')].some(item => item.getAttribute('href') === '#/changements?ville=lille&vue=barres&mesure=kilo')); checks++;
assert.ok(doc.body.textContent.includes('Année et promotions non documentées')); checks++;
assert.ok([...doc.querySelectorAll('a')].some(item => item.href.includes('olivierdauvers.fr') && item.rel.includes('noopener'))); checks++;
assert.equal(doc.querySelectorAll('[data-local-comparison]').length, 1); checks++;
assert.equal(card(code).getAttribute('data-basis'), 'kg'); checks++;
assert.equal(card(code).querySelectorAll('svg rect').length, 2); checks++;
assert.ok(card(code).textContent.includes('+10 %')); checks++;
assert.ok(card(code).querySelector('a[href="https://prices.openfoodfacts.org/prices/1"]')); checks++;
assert.ok(card(code).querySelector('a[href="https://prices.openfoodfacts.org/prices/2"]')); checks++;
assert.ok(card(code).textContent.includes(place.name)); checks++;
assert.equal(card('8000000000105').getAttribute('data-basis'), 'L'); checks++;
assert.ok(card('8000000000105').textContent.includes('1,50') && card('8000000000105').textContent.includes('/L')); checks++;
for (const itemCode of ['8000000000102', '8000000000104']) { assert.equal(card(itemCode).getAttribute('data-state'), 'empty'); assert.ok(card(itemCode).textContent.includes('Aucun prix au kilo reçu')); checks++; }
assert.ok(!card('8000000000104').textContent.includes('3,45')); checks++;
button('Paquet', card('8000000000104')).click();
await until(() => card('8000000000104').getAttribute('data-state') === 'single', 'paquet disponible uniquement après sélection explicite');
assert.ok(card('8000000000104').textContent.includes('3,45')); checks++;
assert.ok(!card('8000000000104').textContent.includes('6,90')); checks++;
assert.ok(card('8000000000104').querySelector('a[href="https://prices.openfoodfacts.org/prices/7"]')); checks++;
button('Base inconnue', card('8000000000102')).click();
await until(() => card('8000000000102').getAttribute('data-basis') === 'unknown', 'base inconnue consultée explicitement');
assert.ok(card('8000000000102').textContent.includes('Base du prix non précisée')); checks++;
assert.ok(card('8000000000102').textContent.includes('Promotion non renseignée')); checks++;
for (const itemCode of ['8000000000102', '8000000000103', '8000000000104', '8000000000105']) { assert.equal(card(itemCode).querySelectorAll('[data-local-comparison]').length, 0); checks++; }
assert.ok(card('8000000000103').textContent.includes('Source momentanément indisponible')); checks++;
button('Paquet', card(code)).click();
await until(() => card(code).getAttribute('data-basis') === 'pack', 'base propre à chaque carte');
assert.ok(card(code).textContent.includes('+25 %')); checks++;
assert.ok(card(code).querySelector('a[href="https://prices.openfoodfacts.org/prices/4"]')); checks++;
assert.ok(!card(code).querySelector('a[href="https://prices.openfoodfacts.org/prices/1"]')); checks++;
assert.equal(card('8000000000105').getAttribute('data-basis'), 'L'); checks++;
button('Points').click();
await until(() => doc.querySelector('[data-local-comparison]')?.getAttribute('data-view') === 'points', 'points des observations locales');
assert.equal(card(code).querySelectorAll('svg rect').length, 0); checks++;
assert.equal(card(code).querySelectorAll('svg circle').length, 2); checks++;
assert.equal(button('Points').getAttribute('aria-pressed'), 'true'); checks++;
for (const link of doc.querySelectorAll('a[href^="#/explorer/"]')) { const url = new URL(link.getAttribute('href').slice(1), window.location.origin); assert.equal(url.searchParams.get('ville'), 'lille'); assert.equal(url.searchParams.get('vue'), 'points'); checks++; }
const comparisonLink = new URL(card(code).querySelector('a[href^="#/explorer/"]').getAttribute('href').slice(1), window.location.origin);
assert.equal(comparisonLink.searchParams.get('groupe'), 'fixture-pack'); checks++;
assert.equal(window.location.search, '?ville=lille'); checks++;
assert.equal(doc.querySelectorAll('a button, button a, button button').length, 0); checks++;
for (const fieldset of doc.querySelectorAll('fieldset')) { assert.ok(fieldset.querySelector('legend')?.textContent); checks++; }
assert.deepEqual(errors, []); checks++;
window.close();
for (const channel of channels) { channel.port1.close(); channel.port2.close(); }
console.log(`${checks} vérifications DOM et hydratation de l’accueil réussies (fixtures isolées, aucun réseau).`);
