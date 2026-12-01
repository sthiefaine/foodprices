import { referenceFinalComparison, referenceMetricValue, referencePacks, referenceTimeline, referenceTimelineMeta } from './reference-timeline';

export const formatExample = Object.freeze({
  name: 'Chips Lay’s cuites au four', oldGrams: 130, newGrams: 120,
  oldPriceMinor: 149, newPriceMinor: 161,
  source: 'Le Web Grande Conso / Éditions Dauvers · a3distrib by NielsenIQ',
  sourceUrl: 'https://www.olivierdauvers.fr/2026/11/30/vers-le-retour-de-la-shrinkflation-lexemple-de-lays/',
  status: 'ÉTUDE HISTORIQUE PUBLIÉE — illustration transcrite, aucun prix local actuel',
});
export const exampleValues = referenceFinalComparison;
export const decimal = (value: number, digits = 2) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
export const signedPercent = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${decimal(Math.abs(value), 1)} %`;
export function escapeGraphicXml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}

export type GraphicView = 'courbes' | 'barres' | 'formats';
export type GraphicMeasure = 'paquet' | 'kilo';
export interface GraphicOptions { view: GraphicView; measure: GraphicMeasure; showDistribution: boolean }
export const defaultGraphicOptions: GraphicOptions = { view: 'courbes', measure: 'kilo', showDistribution: false };
export function parseGraphicOptions(params: { vue?: string; mesure?: string; diffusion?: string }): GraphicOptions {
  return { view: params.vue === 'barres' || params.vue === 'formats' ? params.vue : 'courbes', measure: params.mesure === 'paquet' ? 'paquet' : 'kilo', showDistribution: params.diffusion === 'oui' };
}

export interface GraphicNode {
  tag: 'g' | 'path' | 'line' | 'rect' | 'text' | 'circle' | 'polygon';
  attrs: Record<string, string | number>;
  text?: string;
  children?: GraphicNode[];
  pointIndex?: number;
}
export interface GraphicScene { width: number; height: number; title: string; description: string; nodes: GraphicNode[] }
const oldColor = '#96544d', newColor = '#217044', ink = '#232320', muted = '#65655e', rule = '#deddd6';
const node = (tag: GraphicNode['tag'], attrs: GraphicNode['attrs'], text?: string): GraphicNode => ({ tag, attrs, ...(text !== undefined ? { text } : {}) });
const label = (x: number, y: number, text: string, attrs: GraphicNode['attrs'] = {}) => node('text', { x, y, fontSize: 13, fill: muted, ...attrs }, text);
const line = (x1: number, y1: number, x2: number, y2: number, attrs: GraphicNode['attrs'] = {}) => node('line', { x1, y1, x2, y2, stroke: rule, ...attrs });
export const graphicViewLabel = (view: GraphicView) => view === 'courbes' ? 'Courbes' : view === 'barres' ? 'Barres' : 'Avant / après';
export const graphicMeasureLabel = (measure: GraphicMeasure) => measure === 'kilo' ? 'Prix au kilo' : 'Prix du paquet';

/** A shared scene makes the on-screen graphic and its exported SVG use the same data and view. */
export function buildReferenceScene(options: GraphicOptions): GraphicScene {
  const width = 1120, left = 72, right = 1070;
  const metric = options.measure === 'kilo' ? 'unit' : 'package';
  const suffix = options.measure === 'kilo' ? '€/kg' : '€ / paquet';
  const x = (index: number) => left + referenceTimeline[index]!.dayOffset / 182 * (right - left);
  const title = `${graphicViewLabel(options.view)} · ${graphicMeasureLabel(options.measure)}`;
  const description = `${referenceTimelineMeta.periodLabel}. Deux séries de formats distincts : 130 g et 120 g. Prix moyens France transcrits de l’illustration, pas de prix locaux actuels. Les valeurs absentes restent inconnues.`;
  const nodes: GraphicNode[] = [];
  nodes.push(label(left, 24, options.measure === 'kilo' ? 'PRIX AU KILO (€/kg)' : 'PRIX DU PAQUET (€ / paquet)', { fontSize: 14, fontWeight: 700, fill: ink }));
  nodes.push(label(right, 24, 'Ancien 130 g', { textAnchor: 'end', fill: oldColor }));
  nodes.push(node('circle', { cx: right - 112, cy: 19, r: 4, fill: '#fff', stroke: oldColor, strokeWidth: 2 }));
  nodes.push(label(right - 150, 24, 'Nouveau 120 g', { textAnchor: 'end', fill: newColor }));
  nodes.push(node('polygon', { points: `${right - 277},14 ${right - 272},19 ${right - 277},24 ${right - 282},19`, fill: newColor }));

  if (options.view === 'formats') {
    nodes.push(label(560, 73, 'DEUX FORMATS COEXISTENT AU 30 NOVEMBRE', { fontSize: 15, fill: ink, textAnchor: 'middle', fontWeight: 700 }));
    const columns = [{ x: 310, pack: 'old' as const, color: oldColor }, { x: 810, pack: 'new' as const, color: newColor }];
    for (const column of columns) {
      const pack = referencePacks[column.pack];
      nodes.push(node('rect', { x: column.x - 180, y: 100, width: 360, height: 236, fill: '#faf9f5', stroke: rule }));
      nodes.push(label(column.x, 138, column.pack === 'old' ? 'ANCIEN FORMAT' : 'NOUVEAU FORMAT', { textAnchor: 'middle', fill: column.color, fontWeight: 700 }));
      nodes.push(label(column.x, 209, `${pack.grams} g`, { textAnchor: 'middle', fill: ink, fontSize: 58, fontWeight: 700 }));
      const value = referenceMetricValue(referenceTimeline.at(-1)!, column.pack, metric)!;
      nodes.push(label(column.x, 273, `${decimal(value)} ${suffix}`, { textAnchor: 'middle', fill: column.color, fontSize: 33, fontWeight: 700 }));
      nodes.push(label(column.x, 310, 'Valeur de l’illustration au 30 nov.', { textAnchor: 'middle' }));
    }
    nodes.push(label(560, 224, '→', { textAnchor: 'middle', fill: ink, fontSize: 44 }));
    nodes.push(label(560, 381, `${signedPercent(options.measure === 'kilo' ? exampleValues.unitChange : exampleValues.packageChange)} entre les deux formats`, { textAnchor: 'middle', fill: newColor, fontSize: 23, fontWeight: 700 }));
    nodes.push(label(560, 418, 'Cette comparaison n’est pas une hausse mesurée de juin à novembre.', { textAnchor: 'middle', fontSize: 14 }));
    return { width, height: 450, title, description, nodes };
  }

  const allValues = referenceTimeline.flatMap(point => [referenceMetricValue(point, 'old', metric), referenceMetricValue(point, 'new', metric)]).filter((value): value is number => value !== null);
  const low = Math.min(...allValues), high = Math.max(...allValues);
  const range = high - low;
  const minimum = options.view === 'barres' ? 0 : options.measure === 'kilo' ? Math.floor((low - range * .25) * 2) / 2 : Math.floor((low - range * .25) * 20) / 20;
  const maximum = options.measure === 'kilo' ? Math.ceil((high + range * .3) * 2) / 2 : Math.ceil((high + range * .3) * 20) / 20;
  const top = 70, bottom = 342;
  const y = (value: number) => bottom - (value - minimum) / (maximum - minimum) * (bottom - top);
  for (let tick = 0; tick <= 4; tick++) {
    const value = minimum + (maximum - minimum) * tick / 4;
    nodes.push(line(left, y(value), right, y(value), { strokeDasharray: tick ? '3 5' : 'none' }));
    nodes.push(label(left - 13, y(value) + 4, decimal(value, options.measure === 'kilo' ? 1 : 2), { textAnchor: 'end' }));
  }
  nodes.push(line(x(10) - 25, top, x(10) - 25, bottom, { stroke: '#b5b8ab', strokeDasharray: '4 6' }));
  nodes.push(label(x(10) - 18, top - 13, 'Les deux formats coexistent', { fontSize: 12, fill: ink }));
  for (const pack of ['old', 'new'] as const) {
    const color = pack === 'old' ? oldColor : newColor;
    const values = referenceTimeline.flatMap((point, index) => {
      const value = referenceMetricValue(point, pack, metric);
      return value === null ? [] : [{ value, index }];
    });
    if (options.view === 'courbes') {
      const path = values.map(({ value, index }, i) => `${i ? 'L' : 'M'}${x(index).toFixed(2)},${y(value).toFixed(2)}`).join(' ');
      nodes.push(node('path', { d: path, fill: 'none', stroke: color, strokeWidth: 3, strokeDasharray: pack === 'old' ? '5 5' : 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }
    for (const { value, index } of values) {
      const cx = x(index), cy = y(value);
      const children: GraphicNode[] = [node('rect', { x: cx - 18, y: cy - 20, width: 36, height: 40, fill: 'transparent' })];
      if (options.view === 'barres') children.push(node('rect', { x: cx + (pack === 'old' ? -20 : 2), y: cy, width: 18, height: bottom - cy, fill: pack === 'old' ? '#d3a29b' : newColor, stroke: color, strokeWidth: 1 }));
      else children.push(pack === 'old' ? node('circle', { cx, cy, r: 5, fill: '#fff', stroke: color, strokeWidth: 2.5 }) : node('polygon', { points: `${cx},${cy - 6} ${cx + 6},${cy} ${cx},${cy + 6} ${cx - 6},${cy}`, fill: color }));
      if (options.view === 'courbes' || index >= 10) children.push(label(cx + (pack === 'old' ? -5 : 6), cy + (pack === 'old' ? 25 : -15), decimal(value), { fill: color, textAnchor: 'middle', fontWeight: 700, fontSize: 12 }));
      nodes.push({ tag: 'g', attrs: { role: 'button', tabIndex: 0, 'aria-label': `${referenceTimeline[index]!.label}, ${pack === 'old' ? 'ancien 130 g' : 'nouveau 120 g'} : ${decimal(value)} ${suffix}`, 'data-reference-point': index }, pointIndex: index, children });
    }
  }
  referenceTimeline.forEach((point, index) => nodes.push(label(x(index), bottom + 29, point.label, { textAnchor: 'middle', fontSize: 12 })));
  nodes.push(label(right, bottom + 53, 'Date dans l’illustration · année non indiquée', { textAnchor: 'end', fontSize: 12 }));
  nodes.push(label(left, bottom + 53, options.view === 'courbes' ? 'Points transcrits ; traits pour guider la lecture.' : 'Barres : origine à zéro.', { fontSize: 12 }));

  if (options.showDistribution) {
    const distributionTop = 470, distributionBottom = 584;
    nodes.push(line(left, 416, right, 416, { stroke: ink }));
    nodes.push(label(left, 443, 'DIFFUSION DANS LES DRIVES (DN, %)', { fontSize: 13, fill: ink, fontWeight: 700 }));
    const dy = (value: number) => distributionBottom - value / 100 * (distributionBottom - distributionTop);
    for (const value of [0, 50, 100]) {
      nodes.push(line(left, dy(value), right, dy(value), { strokeDasharray: value ? '3 5' : 'none' }));
      nodes.push(label(left - 13, dy(value) + 4, String(value), { textAnchor: 'end', fontSize: 11 }));
    }
    referenceTimeline.forEach((point, index) => {
      for (const pack of ['old', 'new'] as const) {
        const value = referenceMetricValue(point, pack, 'distribution');
        if (value === null) continue;
        const bx = x(index) + (pack === 'old' ? -19 : 2);
        nodes.push(node('rect', { x: bx, y: dy(value), width: 17, height: distributionBottom - dy(value), fill: pack === 'old' ? '#d3a29b' : newColor }));
        nodes.push(label(bx + 8.5, dy(value) - 6, String(value), { textAnchor: 'middle', fontSize: 11, fill: pack === 'old' ? oldColor : newColor }));
      }
      nodes.push(label(x(index), 610, point.label, { textAnchor: 'middle', fontSize: 12 }));
    });
    nodes.push(label(left, 642, 'DN de l’illustration nationale. Ce pourcentage n’indique pas un stock disponible aujourd’hui.', { fontSize: 12 }));
    return { width, height: 660, title, description, nodes };
  }
  return { width, height: 415, title, description, nodes };
}

function serializeNode(value: GraphicNode): string {
  const attributes = Object.entries(value.attrs).filter(([key]) => key !== 'tabIndex' && key !== 'role' && !key.startsWith('data-')).map(([key, attr]) => `${key.replace(/[A-Z]/g, match => '-' + match.toLowerCase())}="${escapeGraphicXml(String(attr))}"`).join(' ');
  return `<${value.tag} ${attributes}>${value.text === undefined ? '' : escapeGraphicXml(value.text)}${value.children?.map(serializeNode).join('') ?? ''}</${value.tag}>`;
}

/** The active chart view is exported, with provenance and no invented observation year. */
export function formatExampleSvg(generatedAt: string, options: GraphicOptions = defaultGraphicOptions): string {
  const scene = buildReferenceScene(options), date = new Date(generatedAt);
  const stamp = Number.isNaN(date.getTime()) ? 'Date de création non disponible' : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(date);
  const text = (x: number, y: number, value: string, size = 20, attrs = '') => `<text x="${x}" y="${y}" font-size="${size}" ${attrs}>${escapeGraphicXml(value)}</text>`;
  const totalHeight = scene.height + 420;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${totalHeight}" viewBox="0 0 1200 ${totalHeight}" role="img" aria-labelledby="title desc"><title id="title">${escapeGraphicXml(scene.title)} · ${escapeGraphicXml(formatExample.name)}</title><desc id="desc">${escapeGraphicXml(formatExample.status)}. ${escapeGraphicXml(scene.description)}</desc><rect width="1200" height="${totalHeight}" fill="#faf9f5"/><g fill="#232320" font-family="Arial, sans-serif">${text(40, 45, 'foodprices / EXEMPLE PÉDAGOGIQUE', 21)}${text(40, 95, 'Chips Lay’s : 130 g → 120 g', 37, 'font-weight="700"')}${text(40, 130, scene.title + ' · Juin à novembre, année non indiquée', 19)}${text(40, 165, 'Deux formats au 30 nov. : paquet +8,1 % · kilo +17,1 % · quantité −7,7 %', 20)}<g transform="translate(40 190)">${scene.nodes.map(serializeNode).join('')}</g>${text(40, scene.height + 235, 'Illustration historique transcrite. Aucun prix local actuel. Promotions non renseignées.', 18)}${text(40, scene.height + 270, 'Prix au kilo calculés avec les formats 130 g et 120 g ; écarts avant arrondi.', 18)}${text(40, scene.height + 305, 'Source : ' + formatExample.source, 17)}${text(40, scene.height + 340, 'Article source : olivierdauvers.fr · publication du 30 novembre 2026', 17)}${text(40, scene.height + 385, 'Fiche créée le ' + stamp + ' · vue ' + graphicViewLabel(options.view), 17)}</g></svg>`;
}
