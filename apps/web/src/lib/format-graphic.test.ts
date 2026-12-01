import { describe, expect, it } from 'vitest';
import { escapeGraphicXml, exampleValues, formatExampleSvg, signedPercent } from './format-graphic';

describe('pedagogical format graphic integrity', () => {
  it('calculates the unit price effect before rounding either price per kilo', () => {
    expect(exampleValues.oldUnit).toBeCloseTo(11.4615384615);
    expect(exampleValues.newUnit).toBeCloseTo(13.4166666667);
    expect(signedPercent(exampleValues.quantityChange)).toBe('−7,7 %');
    expect(signedPercent(exampleValues.packageChange)).toBe('+8,1 %');
    expect(signedPercent(exampleValues.unitChange)).toBe('+17,1 %');
  });
  it('preserves evidence limits, provenance and generation date in the export', () => {
    const svg = formatExampleSvg('2026-12-01T14:00:00Z');
    expect(svg).toContain('EXEMPLE PÉDAGOGIQUE');
    expect(svg).toContain('Aucune évolution locale vérifiée');
    expect(svg).toContain('Dates de relevé et magasin non documentés');
    expect(svg).toContain('Le Web Grande Conso');
    expect(svg).toContain('Fiche créée le 1 décembre 2026');
    expect(svg).toContain('11,46 €/kg');
    expect(svg).toContain('13,42 €/kg');
    expect(svg).not.toContain('<image');
    expect(svg).not.toContain('<script');
  });
  it('escapes XML in text including quotes and never embeds arbitrary dates as markup', () => {
    expect(escapeGraphicXml('<a x="1">A&B\'s</a>')).toBe('&lt;a x=&quot;1&quot;&gt;A&amp;B&apos;s&lt;/a&gt;');
    const svg = formatExampleSvg('<script>alert(1)</script>');
    expect(svg).toContain('Date de création non disponible');
    expect(svg).not.toContain('<script>');
  });
});
