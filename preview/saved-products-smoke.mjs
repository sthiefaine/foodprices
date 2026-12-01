import { build } from 'esbuild';
import { strict as assert } from 'node:assert';
import { JSDOM, VirtualConsole } from 'jsdom';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const key = 'foodprices.saved-products.v1';
const oil = { code: '8000000000101', name: 'Huile de test', brands: 'Fixture', imageUrl: null };
const oats = { code: '8000000000102', name: 'Avoine de test', brands: 'Fixture', imageUrl: null };
const extra = { code: '8000000000103', name: 'Riz de test', brands: 'Fixture', imageUrl: null };
const full = Array.from({ length: 20 }, (_, i) => ({ code: String(8000000000000 + i), name: `Produit de test ${i}`, brands: 'Fixture', imageUrl: null }));
// Deliberately isolated fixtures: no test prices or products are exposed by the public application.
const compiled = await build({
  absWorkingDir: root,
  stdin: { contents: `import {hydrateRoot} from 'react-dom/client';import {renderToString} from 'react-dom/server';import {createElement as h} from 'react';import {FavoriteButton,SavedProductsView} from './apps/web/src/components/saved-products';const node=h('div',null,h(FavoriteButton,{product:${JSON.stringify(oil)}}),h(FavoriteButton,{product:${JSON.stringify(oats)}}),h(SavedProductsView,{city:'lille'}));const root=document.getElementById('root');root.innerHTML=renderToString(node);hydrateRoot(root,node,{onRecoverableError(error){console.error(error.message);}});`, resolveDir: root, sourcefile: 'saved-products-smoke-entry.tsx' },
  bundle: true, write: false, outfile: 'saved-products-smoke.js', format: 'iife', platform: 'browser', jsx: 'automatic', tsconfig: 'tsconfig.base.json',
  loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{ name: 'test-link', setup(api) { api.onResolve({ filter: /^next\/link$/ }, () => ({ path: fileURLToPath(new URL('./src/link.tsx', import.meta.url)) })); } }],
});
const html = `<!doctype html><div id="root"></div><script>${compiled.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`;
const channels = [], errors = [], virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', error => errors.push(error.message));
virtualConsole.on('error', error => errors.push(String(error)));
function render(mode = 'normal') {
  return new JSDOM(html, { url: 'https://foodprices.test/mes-produits?ville=lille', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole, beforeParse(window) {
    window.TextEncoder = TextEncoder; window.TextDecoder = TextDecoder; window.ReadableStream = ReadableStream;
    window.MessageChannel = class extends MessageChannel { constructor() { super(); channels.push(this); } };
    if (mode === 'blocked') Object.defineProperty(window, 'localStorage', { get() { throw new window.DOMException('Blocked for test', 'SecurityError'); } });
    if (mode === 'future') window.localStorage.setItem(key, JSON.stringify({ version: 99, products: [oats] }));
    if (mode === 'invalid') window.localStorage.setItem(key, '{broken');
    if (mode === 'full') window.localStorage.setItem(key, JSON.stringify({ version: 1, products: full }));
  } });
}
let checks = 0;
async function until(condition, label) { const start = Date.now(); while (!condition()) { if (Date.now() - start > 4000) throw new Error(`Mes produits : ${label}; ${JSON.stringify(errors)}`); await new Promise(resolve => setTimeout(resolve, 10)); } checks++; }
const toggle = (doc, name) => doc.querySelector(`button[aria-label*="${name}"][aria-pressed]`);
const savedLink = (doc, code) => [...doc.querySelectorAll('a[href]')].find(item => item.getAttribute('href').includes(`/explorer/${code}?`));

const normal = render(), doc = normal.window.document;
await until(() => toggle(doc, oil.name) && !toggle(doc, oil.name).disabled, 'favoris interactifs après hydratation');
assert.equal(doc.querySelectorAll('button button, a button, button a').length, 0); checks++;
assert.ok([...doc.querySelectorAll('a')].some(item => item.getAttribute('href')?.includes('q=huile') && item.getAttribute('href')?.includes('ville=lille'))); checks++;
toggle(doc, oil.name).click();
await until(() => toggle(doc, oil.name).getAttribute('aria-pressed') === 'true' && Boolean(savedLink(doc, oil.code)), 'ajout partagé entre bouton et liste');
assert.ok(savedLink(doc, oil.code).getAttribute('href').includes('ville=lille')); checks++;
let persisted = JSON.parse(normal.window.localStorage.getItem(key));
assert.deepEqual(Object.keys(persisted.products[0]).sort(), ['brands', 'code', 'imageUrl', 'name']); checks++;
assert.equal(persisted.version, 1); checks++;
const urlBeforeRemove = normal.window.location.href;
const removeButton = [...doc.querySelectorAll('button')].find(item => item.textContent === 'Retirer');
removeButton.focus(); removeButton.click();
await until(() => toggle(doc, oil.name).getAttribute('aria-pressed') === 'false' && !savedLink(doc, oil.code), 'retrait sans navigation');
await until(() => doc.activeElement?.tagName === 'A' && doc.activeElement.getAttribute('href')?.includes('/explorer?ville=lille'), 'focus préservé après retrait du dernier produit');
assert.equal(normal.window.location.href, urlBeforeRemove); checks++;
const external = JSON.stringify({ version: 1, products: [oats] });
normal.window.localStorage.setItem(key, external);
normal.window.dispatchEvent(new normal.window.StorageEvent('storage', { key, newValue: external, storageArea: normal.window.localStorage }));
await until(() => toggle(doc, oats.name).getAttribute('aria-pressed') === 'true' && Boolean(savedLink(doc, oats.code)), 'synchronisation autre onglet');
normal.window.localStorage.setItem(key, JSON.stringify({ version: 1, products: [oats, extra] }));
toggle(doc, oil.name).click();
await until(() => Boolean(savedLink(doc, oil.code)) && Boolean(savedLink(doc, extra.code)), 'relecture avant mutation même sans événement storage livré');
assert.equal(JSON.parse(normal.window.localStorage.getItem(key)).products.length, 3); checks++;
normal.window.dispatchEvent(new normal.window.StorageEvent('storage', { key: 'unrelated-key', newValue: '{}' }));
await new Promise(resolve => setTimeout(resolve, 10));
assert.equal(toggle(doc, oats.name).getAttribute('aria-pressed'), 'true'); checks++;
Object.defineProperty(normal.window, 'localStorage', { get() { throw new normal.window.DOMException('Blocked after hydration', 'SecurityError'); } });
toggle(doc, oil.name).click();
await until(() => toggle(doc, oil.name).getAttribute('aria-pressed') === 'false' && Boolean(savedLink(doc, oats.code)) && Boolean(savedLink(doc, extra.code)), 'mémoire préservée lorsque le stockage devient inaccessible');
normal.window.close();

for (const mode of ['blocked', 'future']) {
  const instance = render(mode), current = instance.window.document;
  await until(() => toggle(current, oil.name) && !toggle(current, oil.name).disabled, `${mode} : action disponible`);
  toggle(current, oil.name).click();
  await until(() => Boolean(savedLink(current, oil.code)) && current.body.textContent.includes('Conservés pour cette session'), `${mode} : ajout en mémoire sans erreur`);
  if (mode === 'future') { assert.equal(JSON.parse(instance.window.localStorage.getItem(key)).version, 99); checks++; }
  instance.window.close();
}
const capacity = render('full'), fullDoc = capacity.window.document;
await until(() => toggle(fullDoc, oil.name) && !toggle(fullDoc, oil.name).disabled, 'liste complète restaurée');
toggle(fullDoc, oil.name).click();
await until(() => fullDoc.body.textContent.includes('20 produits maximum'), 'limite expliquée');
assert.equal(toggle(fullDoc, oil.name).getAttribute('aria-pressed'), 'false'); checks++;
assert.equal(JSON.parse(capacity.window.localStorage.getItem(key)).products.length, 20); checks++;
assert.ok(!savedLink(fullDoc, oil.code)); checks++;
capacity.window.close();
const invalid = render('invalid'), invalidDoc = invalid.window.document;
await until(() => toggle(invalidDoc, oil.name) && !toggle(invalidDoc, oil.name).disabled && Boolean(invalidDoc.querySelector('[role="note"]')), 'liste illisible signalée sans bloquer les actions');
toggle(invalidDoc, oil.name).click();
await until(() => Boolean(savedLink(invalidDoc, oil.code)), 'nouvelle liste utilisable après données illisibles');
invalid.window.close();
assert.deepEqual(errors, []);
for (const channel of channels) { channel.port1.close(); channel.port2.close(); }
console.log(`${checks} vérifications DOM et hydratation de Mes produits réussies (données de test, aucun réseau).`);
