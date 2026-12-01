import { describe, expect, it } from 'vitest';
import { buildReferenceScene, defaultGraphicOptions, escapeGraphicXml, exampleValues, formatExampleSvg, parseGraphicOptions, signedPercent } from './format-graphic';

describe('pedagogical reference infographic integrity', () => {
  it('calculates the final-date cross-format unit price effect before rounding', () => {
    expect(exampleValues.oldUnit).toBeCloseTo(11.4615384615);
    expect(exampleValues.newUnit).toBeCloseTo(13.4166666667);
    expect(signedPercent(exampleValues.quantityChange)).toBe('−7,7 %');
    expect(signedPercent(exampleValues.packageChange)).toBe('+8,1 %');
    expect(signedPercent(exampleValues.unitChange)).toBe('+17,1 %');
  });
  it('normalizes deep-linked views and measures without accepting unknown modes', () => {
    expect(parseGraphicOptions({ vue: 'barres', mesure: 'kilo', diffusion: 'non' })).toEqual({ view: 'barres', measure: 'kilo', showDistribution: false });
    expect(parseGraphicOptions({ vue: '<script>', mesure: 'quantity' })).toEqual(defaultGraphicOptions);
  });
  it('keeps absent new-format observations absent and uses real calendar intervals', () => {
    const scene = buildReferenceScene(defaultGraphicOptions);
    const points = scene.nodes.filter(node => node.pointIndex !== undefined);
    expect(points).toHaveLength(16); // 13 old-format and 3 new-format observations, not 26 invented values.
    expect(points.filter(node => String(node.attrs['aria-label']).includes('nouveau'))).toHaveLength(3);
    const oldPoints = points.slice(0, 13).map(node => Number(node.children![0]!.attrs.x));
    expect((oldPoints[2]! - oldPoints[1]!) / (oldPoints[1]! - oldPoints[0]!)).toBeCloseTo(16 / 14);
  });
  it('exports the active view and measure, preserving provenance and year uncertainty', () => {
    const svg = formatExampleSvg('2026-12-01T14:00:00Z', { view: 'barres', measure: 'kilo', showDistribution: false });
    expect(svg).toContain('Barres · Prix au kilo');
    expect(svg).toContain('ÉTUDE HISTORIQUE PUBLIÉE');
    expect(svg).toContain('Aucun prix local actuel');
    expect(svg).toContain('année non indiquée');
    expect(svg).toContain('Le Web Grande Conso');
    expect(svg).toContain('Fiche créée le 1 décembre 2026');
    expect(svg).not.toContain('DIFFUSION DANS LES DRIVES');
    expect(svg).not.toContain('<image');
    expect(svg).not.toContain('<script');
  });
  it('uses zero-based bars and a different export scene for the two-format comparison', () => {
    const bars = buildReferenceScene({ view: 'barres', measure: 'paquet', showDistribution: false });
    expect(bars.nodes.some(node => node.tag === 'text' && node.text === '0,00')).toBe(true);
    const formats = formatExampleSvg('2026-12-01T14:00:00Z', { view: 'formats', measure: 'kilo', showDistribution: false });
    expect(formats).toContain('DEUX FORMATS COEXISTENT AU 30 NOVEMBRE');
    expect(formats).toContain('11,46 €/kg');
    expect(formats).toContain('13,42 €/kg');
    expect(formats).not.toContain('Barres : origine à zéro.');
  });
  it('escapes XML in text and never embeds arbitrary dates as markup', () => {
    expect(escapeGraphicXml('<a x="1">A&B\'s</a>')).toBe('&lt;a x=&quot;1&quot;&gt;A&amp;B&apos;s&lt;/a&gt;');
    const svg = formatExampleSvg('<script>alert(1)</script>');
    expect(svg).toContain('Date de création non disponible');
    expect(svg).not.toContain('<script>');
  });
});
