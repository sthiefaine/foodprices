import { build } from 'esbuild';
import { strict as assert } from 'node:assert';
import { JSDOM, VirtualConsole } from 'jsdom';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
// Isolated test fixtures: never exported to preview/build or a public route.
const place = { id: 1, name: 'Magasin de test Lille', city: 'Lille', lat: 50.63, lon: 3.06 };
const price = (id, patch = {}) => ({ id, productCode: '8000000000101', priceMinor: 200, currency: 'EUR', date: '2026-10-01', pricePer: 'pack', location: place, sourceUrl: `https://prices.openfoodfacts.org/prices/${id}`, proofUrl: null, discount: false, discountKnown: true, ...patch });
const base = { code: '8000000000101', category: 'Catégorie de test', label: 'Produit de test', product: null, productStatus: 'ok', historyStatus: 'ok', first: null, last: null, groupKey: null, changePercent: null, coverage: { checkedAt: '2026-12-01T10:00:00Z', since: '2025-12-01', partial: true, rejectedCount: 2, receivedCount: 2 } };
const cards = [
  { ...base, state: 'comparison', first: price(1), last: price(2, { date: '2026-11-01', priceMinor: 250 }), groupKey: 'fixture-group', changePercent: 25 },
  { ...base, code: '8000000000102', label: 'Base inconnue de test', state: 'single', last: price(3, { productCode: '8000000000102', pricePer: 'unknown', discountKnown: false }), coverage: { ...base.coverage, receivedCount: 1 } },
  { ...base, code: '8000000000103', label: 'Source indisponible de test', state: 'empty', historyStatus: 'unavailable', coverage: { ...base.coverage, receivedCount: 0 } },
  { ...base, code: '8000000000104', label: 'Sans relevés de test', state: 'empty', coverage: { ...base.coverage, receivedCount: 0 } },
];
const compiled = await build({
  absWorkingDir: root,
  stdin: { contents: `import {hydrateRoot} from 'react-dom/client';import {renderToString} from 'react-dom/server';import {createElement as h} from 'react';import {HomeComparisons} from './apps/web/src/components/home-comparisons';import {HomeReference} from './apps/web/src/components/home-reference';const node=h('main',null,h(HomeReference,{city:'lille'}),h(HomeComparisons,{cards:${JSON.stringify(cards)},city:'lille',cityLabel:'Lille'}));const root=document.getElementById('root');root.innerHTML=renderToString(node);hydrateRoot(root,node,{onRecoverableError(error){console.error(error.message);}});`, resolveDir: root, sourcefile: 'home-comparisons-smoke-entry.tsx' },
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
const button = label => [...doc.querySelectorAll('button')].find(item => item.textContent === label);
await until(() => Boolean(reference()) && doc.querySelectorAll('[data-home-product]').length === 4, 'rendu serveur et hydratation des deux sections');
await new Promise(resolve => setTimeout(resolve, 30));
assert.equal(reference().getAttribute('role'), 'img'); checks++;
const titleId = reference().getAttribute('aria-labelledby').split(' ')[0];
assert.ok(doc.getElementById(titleId)?.textContent.includes('Lay’s')); checks++;
assert.equal(reference().querySelectorAll('polyline').length, 2); checks++;
const initialLine = reference().querySelector('polyline').getAttribute('points');
button('Prix au kilo').click();
await until(() => reference().getAttribute('data-measure') === 'kilo', 'prix au kilo modifie réellement la mesure');
assert.equal(button('Prix au kilo').getAttribute('aria-pressed'), 'true'); checks++;
assert.ok(reference().querySelector('desc').textContent.includes('€/kg')); checks++;
assert.notEqual(reference().querySelector('polyline').getAttribute('points'), initialLine); checks++;
button('Barres').click();
await until(() => reference().getAttribute('data-view') === 'barres', 'barres de référence');
assert.equal(reference().querySelectorAll('polyline').length, 0); checks++;
assert.equal(reference().querySelectorAll('rect').length, 2); checks++;
const kiloBar = reference().querySelector('rect').getAttribute('y');
button('Prix du paquet').click();
await until(() => reference().getAttribute('data-measure') === 'paquet', 'retour au prix du paquet');
assert.notEqual(reference().querySelector('rect').getAttribute('y'), kiloBar); checks++;
assert.ok([...doc.querySelectorAll('a')].some(item => item.getAttribute('href') === '#/changements?ville=lille&vue=barres&mesure=paquet')); checks++;
assert.ok(doc.body.textContent.includes('Année et promotions non documentées')); checks++;
assert.ok([...doc.querySelectorAll('a')].some(item => item.href.includes('olivierdauvers.fr') && item.rel.includes('noopener'))); checks++;
assert.equal(doc.querySelectorAll('[data-local-comparison]').length, 1); checks++;
assert.equal(card(base.code).querySelectorAll('svg rect').length, 2); checks++;
assert.ok(card(base.code).textContent.includes('+25 %')); checks++;
assert.ok(card(base.code).querySelector('a[href="https://prices.openfoodfacts.org/prices/1"]')); checks++;
assert.ok(card(base.code).querySelector('a[href="https://prices.openfoodfacts.org/prices/2"]')); checks++;
assert.ok(card(base.code).textContent.includes(place.name)); checks++;
assert.ok(card('8000000000102').textContent.includes('Base du prix non précisée')); checks++;
assert.ok(card('8000000000102').textContent.includes('Promotion non renseignée')); checks++;
for (const code of ['8000000000102', '8000000000103', '8000000000104']) { assert.equal(card(code).querySelectorAll('[data-local-comparison]').length, 0); checks++; }
assert.ok(card('8000000000103').textContent.includes('La source fait une pause')); checks++;
assert.ok(card('8000000000104').textContent.includes('La comparaison attend ses relevés')); checks++;
button('⠂ Points').click();
await until(() => doc.querySelector('[data-local-comparison]')?.getAttribute('data-view') === 'points', 'points des observations locales');
assert.equal(card(base.code).querySelectorAll('svg rect').length, 0); checks++;
assert.equal(card(base.code).querySelectorAll('svg circle').length, 2); checks++;
assert.equal(button('⠂ Points').getAttribute('aria-pressed'), 'true'); checks++;
for (const link of doc.querySelectorAll('a[href^="#/explorer/"]')) { const url = new URL(link.getAttribute('href').slice(1), window.location.origin); assert.equal(url.searchParams.get('ville'), 'lille'); assert.equal(url.searchParams.get('vue'), 'points'); checks++; }
const comparisonLink = new URL(card(base.code).querySelector('a[href^="#/explorer/"]').getAttribute('href').slice(1), window.location.origin);
assert.equal(comparisonLink.searchParams.get('groupe'), 'fixture-group'); checks++;
assert.equal(window.location.search, '?ville=lille'); checks++;
assert.equal(doc.querySelectorAll('a button, button a, button button').length, 0); checks++;
for (const fieldset of doc.querySelectorAll('fieldset')) { assert.ok(fieldset.querySelector('legend')?.textContent); checks++; }
assert.deepEqual(errors, []); checks++;
window.close();
for (const channel of channels) { channel.port1.close(); channel.port2.close(); }
console.log(`${checks} vérifications DOM et hydratation de l’accueil réussies (fixtures isolées, aucun réseau).`);
