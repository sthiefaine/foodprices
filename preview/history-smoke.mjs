import { build } from 'esbuild';
import { strict as assert } from 'node:assert';
import { JSDOM, VirtualConsole } from 'jsdom';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const code = '1234567890123';
const location = { id: 1, name: 'Magasin A', city: 'Montpellier', lat: 43.61, lon: 3.87 };
const price = (id, date, priceMinor, extra = {}) => ({ id, date, priceMinor, productCode: code, currency: 'EUR', pricePer: 'pack', location, sourceUrl: `https://prices.openfoodfacts.org/prices/${id}`, proofUrl: null, discount: false, discountKnown: true, ...extra });
// Test fixtures only: these amounts are never shown by a public route.
const observations = [
  price(1, '2026-10-01', 100), price(2, '2026-10-11', 110), price(3, '2026-10-25', 120),
  price(4, '2026-10-01', 80, { location: { ...location, id: 2, name: 'Magasin B' } }),
  price(5, '2026-10-25', 90, { location: { ...location, id: 2, name: 'Magasin B' } }),
  price(11, '2026-10-25', 95, { location: { ...location, id: 2, name: 'Magasin B' } }),
  price(6, '2026-10-01', 900, { pricePer: 'kg' }), price(7, '2026-10-25', 920, { pricePer: 'kg' }),
  price(8, '2026-10-01', 90, { discount: true }), price(9, '2026-10-25', 110, { discount: true }),
  price(10, '2026-10-25', 50, { pricePer: 'unknown', discountKnown: false }),
];
const props = { observations, name: 'Produit de test', code, city: 'montpellier', cityLabel: 'Montpellier', checkedAt: '2026-12-01T10:00:00Z', hasMore: true, since: '2025-12-01' };
const compiled = await build({
  absWorkingDir: root, stdin: { contents: `import {hydrateRoot} from 'react-dom/client';import {renderToString} from 'react-dom/server';import {createElement} from 'react';import {ObservedPriceHistory} from './apps/web/src/components/observed-price-history';const data=${JSON.stringify(props)};const query=new URLSearchParams(location.search);const testCase=query.get('testCase');const node=createElement(ObservedPriceHistory,{...data,initialBasis:query.get('base')||undefined,initialGroup:query.get('groupe')||undefined,observations:testCase==='unknown'?data.observations.filter(item=>item.pricePer==='unknown'):testCase==='packOnly'?data.observations.filter(item=>item.pricePer==='pack'):data.observations});const root=document.getElementById('root');root.innerHTML=renderToString(node);hydrateRoot(root,node,{onRecoverableError(error){console.error(error.message);}});`, resolveDir: root, sourcefile: 'history-smoke-entry.tsx' },
  bundle: true, write: false, outfile: 'history-smoke.js', format: 'iife', platform: 'browser', jsx: 'automatic', tsconfig: 'tsconfig.base.json',
  loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' },
});
const errors = [], virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', error => errors.push(error.message));
virtualConsole.on('error', error => errors.push(String(error)));
const channels = [];
const html = `<!doctype html><div id="root"></div><script>${compiled.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`;
function render(url) { return new JSDOM(html, { url, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole, beforeParse(window) { window.TextEncoder = TextEncoder; window.TextDecoder = TextDecoder; window.ReadableStream = ReadableStream; window.MessageChannel = class extends MessageChannel { constructor() { super(); channels.push(this); } }; } }); }
const dom = render(`https://foodprices.test/explorer/${code}?ville=montpellier`);
const { window } = dom, doc = window.document;
let checks = 0;
async function until(condition, label) { const start = Date.now(); while (!condition()) { if (Date.now() - start > 4000) throw new Error(`Historique : ${label}; ${JSON.stringify(errors)}`); await new Promise(resolve => setTimeout(resolve, 10)); } checks++; }
const button = label => [...doc.querySelectorAll('button')].find(item => item.textContent === label);
const select = () => doc.querySelector('select');
async function choose(predicate) { const option = [...select().options].find(item => predicate(item.textContent)); assert.ok(option); checks++; select().value = option.value; select().dispatchEvent(new window.Event('change', { bubbles: true })); await until(() => select().value === option.value && new URL(window.location.href).searchParams.get('groupe') === option.value, 'sélection du groupe et conservation URL'); }
await until(() => Boolean(select()), 'rendu du sélecteur');
assert.ok(select().selectedOptions[0].textContent.includes('€/kg')); checks++;
assert.equal(doc.querySelectorAll('svg [role="button"]').length, 2); checks++;
await choose(text => text.includes('Magasin A') && text.includes('paquet') && text.includes('sans promotion'));
assert.equal(doc.querySelectorAll('svg [role="button"]').length, 3); checks++;
assert.ok(doc.body.textContent.includes('+20 %')); checks++;
button('Barres').click();
await until(() => doc.querySelector('svg')?.getAttribute('data-view') === 'barres', 'bouton affichant réellement les barres');
assert.equal(doc.querySelectorAll('svg rect').length, 3); checks++;
assert.equal(new URL(window.location.href).searchParams.get('vue'), 'barres'); checks++;
const firstPoint = doc.querySelector('svg [role="button"]');
firstPoint.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
await until(() => firstPoint.getAttribute('aria-pressed') === 'true', 'sélection clavier du point');
assert.equal(new URL(window.location.href).searchParams.get('releve'), '1'); checks++;
assert.equal(new URL(window.location.href).searchParams.get('base'), 'pack'); checks++;
assert.ok(doc.querySelector('a[href="https://prices.openfoodfacts.org/prices/1"]')); checks++;
button('3 mois').click();
await until(() => button('3 mois').getAttribute('aria-pressed') === 'true', 'période tactile');
assert.equal(new URL(window.location.href).searchParams.get('periode'), '3m'); checks++;
button('Partager cette vue').click();
await until(() => Boolean(doc.querySelector('input[aria-label="Lien à copier"]')), 'partage sans API presse-papiers');
const shared = new URL(doc.querySelector('input[aria-label="Lien à copier"]').value);
assert.equal(shared.searchParams.get('ville'), 'montpellier'); checks++;
assert.equal(shared.searchParams.get('periode'), '3m'); checks++;
assert.equal(shared.searchParams.get('vue'), 'barres'); checks++;
await choose(text => text.includes('Magasin B'));
await until(() => doc.querySelector('h3')?.textContent === 'Magasin B', 'magasin isolé');
assert.equal(doc.querySelectorAll('svg [role="button"]').length, 3); checks++;
const sameDayBars = [...doc.querySelectorAll('svg rect')].map(item => Number(item.getAttribute('x')));
assert.equal(new Set(sameDayBars).size, 3); checks++;
assert.ok(!doc.body.textContent.includes('Écart des montants observés')); checks++;
await choose(text => text.includes('€/kg'));
await until(() => doc.querySelector('svg title')?.textContent?.includes('€/kg'), 'base unitaire distincte');
assert.equal(doc.querySelectorAll('svg [role="button"]').length, 2); checks++;
assert.equal(new URL(window.location.href).searchParams.get('base'), 'kg'); checks++;
await choose(text => text.includes('paquet') && text.includes('promotion signalée') && !text.includes('sans promotion'));
await until(() => doc.body.textContent.includes('ne forment pas une série'), 'promotions non comparables');
assert.equal(doc.querySelectorAll('svg path').length, 0); checks++;
assert.ok(!doc.body.textContent.includes('Écart des montants observés')); checks++;
assert.equal(select().options.length, 4); checks++;
assert.equal(doc.querySelectorAll('tbody tr').length, 11); checks++;
assert.ok(doc.body.textContent.includes('sélection est partielle')); checks++;
assert.ok(doc.body.textContent.includes('Format au jour des relevés non confirmé')); checks++;
window.close();
const raw = render(`https://foodprices.test/explorer/${code}?ville=montpellier&testCase=unknown`);
const rawDoc = raw.window.document;
await until(() => [...rawDoc.querySelectorAll('strong')].some(item => item.textContent.includes('0,50') && !item.closest('details')), 'prix à base inconnue visible sans déplier');
assert.equal(rawDoc.querySelectorAll('select').length, 0); checks++;
assert.ok([...rawDoc.querySelectorAll('p')].some(item => item.textContent === 'Base du prix non précisée' && !item.closest('details'))); checks++;
assert.ok(rawDoc.body.textContent.includes('Présence d’une promotion non renseignée')); checks++;
await new Promise(resolve => setTimeout(resolve, 20));
[...rawDoc.querySelectorAll('button')].find(item => item.textContent === 'Partager cette fiche').click();
await until(() => Boolean(rawDoc.querySelector('input[aria-label="Lien à copier"]')), 'partage de la fiche sans graphique');
raw.window.close();
const missing = render(`https://foodprices.test/explorer/${code}?ville=montpellier&testCase=packOnly&base=kg`);
const missingDoc = missing.window.document;
await until(() => missingDoc.body.textContent.includes('Aucun relevé sur cette base'), 'pas de prix kilo déduit des seuls paquets');
assert.equal(missingDoc.querySelectorAll('svg').length, 0); checks++;
assert.equal([...missingDoc.querySelectorAll('strong')].filter(item => !item.closest('details')).length, 0); checks++;
assert.ok(missingDoc.querySelectorAll('tbody tr').length > 0); checks++;
assert.equal(missingDoc.querySelector('select').selectedOptions[0].disabled, true); checks++;
await new Promise(resolve => setTimeout(resolve, 20));
[...missingDoc.querySelectorAll('button')].find(item => item.textContent === 'Partager cette fiche').click();
await until(() => Boolean(missingDoc.querySelector('input[aria-label="Lien à copier"]')), 'partage de la base kilo vide');
assert.equal(new URL(missingDoc.querySelector('input').value).searchParams.get('base'), 'kg'); checks++;
const missingSelect = missingDoc.querySelector('select');
const packOption = [...missingSelect.options].find(item => item.textContent.includes('sans promotion'));
missingSelect.value = packOption.value;
missingSelect.dispatchEvent(new missing.window.Event('change', { bubbles: true }));
await until(() => missingDoc.querySelectorAll('svg [role="button"]').length > 0, 'sélection explicite du paquet depuis la base vide');
assert.equal(new URL(missing.window.location.href).searchParams.get('base'), 'pack'); checks++;
missing.window.close();
const packKey = JSON.stringify([code, 'openprices:1', 'pack', false]);
const mismatch = render(`https://foodprices.test/explorer/${code}?ville=montpellier&base=kg&groupe=${encodeURIComponent(packKey)}`);
await until(() => mismatch.window.document.querySelector('svg title')?.textContent.includes('€/kg'), 'groupe paquet incompatible ignoré en base kilo');
assert.ok(mismatch.window.document.querySelector('select').selectedOptions[0].textContent.includes('€/kg')); checks++;
mismatch.window.close();
const unknown = render(`https://foodprices.test/explorer/${code}?ville=montpellier&base=unknown`);
const unknownDoc = unknown.window.document;
await until(() => [...unknownDoc.querySelectorAll('strong')].some(item => !item.closest('details') && item.textContent.includes('0,50')), 'base inconnue explicite ne montre que son propre dernier montant');
assert.equal(unknownDoc.querySelectorAll('svg').length, 0); checks++;
assert.ok(unknownDoc.body.textContent.includes('Présence d’une promotion non renseignée')); checks++;
unknown.window.close();
assert.deepEqual(errors, []);
for (const channel of channels) { channel.port1.close(); channel.port2.close(); }
console.log(`${checks} vérifications DOM et hydratation de l’historique réussies (données de test, aucun réseau).`);
