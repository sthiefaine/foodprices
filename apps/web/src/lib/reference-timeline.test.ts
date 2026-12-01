import { describe, expect, it } from 'vitest';
import { referenceFinalComparison, referenceMetricValue, referencePacks, referenceTimeline, referenceTimelineMeta } from './reference-timeline';

describe('reference image transcription', () => {
  it('keeps all thirteen illustrated prices in integer cents and the two package weights', () => {
    expect(referenceTimeline.map(point => point.oldPriceMinor)).toEqual([162, 162, 156, 159, 159, 158, 158, 159, 160, 153, 150, 149, 149]);
    expect(referenceTimeline.map(point => point.newPriceMinor)).toEqual([null, null, null, null, null, null, null, null, null, null, 155, 159, 161]);
    expect(referencePacks.old.grams).toBe(130);
    expect(referencePacks.new.grams).toBe(120);
    expect(referenceTimeline.every(point => Number.isSafeInteger(point.oldPriceMinor) && (point.newPriceMinor === null || Number.isSafeInteger(point.newPriceMinor)))).toBe(true);
  });

  it('positions real month/day intervals proportionally without assigning a year', () => {
    expect(referenceTimeline.map(point => point.dayOffset)).toEqual([0, 14, 30, 44, 61, 75, 92, 106, 122, 136, 153, 167, 182]);
    expect(referenceTimeline[1]!.dayOffset - referenceTimeline[0]!.dayOffset).toBe(14);
    expect(referenceTimeline[2]!.dayOffset - referenceTimeline[1]!.dayOffset).toBe(16);
    expect(referenceTimeline[4]!.dayOffset - referenceTimeline[3]!.dayOffset).toBe(17);
    expect(referenceTimeline.every(point => /^\d{2}-\d{2}$/.test(point.monthDay) && !('date' in point) && !('year' in point))).toBe(true);
    expect(referenceTimelineMeta.year).toBeNull();
  });

  it('preserves the illustrated distribution values independently from the price series', () => {
    expect(referenceTimeline.map(point => point.oldDistribution)).toEqual([70, 73, 72, 68, 72, 74, 74, 72, 68, 24, 11, 8, 6]);
    expect(referenceTimeline.map(point => point.newDistribution)).toEqual([null, null, null, null, null, null, null, null, null, null, 26, 34, 38]);
    expect(referenceMetricValue(referenceTimeline[10]!, 'new', 'distribution')).toBe(26);
    expect(referenceMetricValue(referenceTimeline[10]!, 'new', 'package')).toBe(1.55);
  });

  it('offers the same intact data to all chart types and keeps missing values null for every measure', () => {
    for (const point of referenceTimeline.slice(0, 10)) {
      for (const measure of ['package', 'unit', 'distribution'] as const) expect(referenceMetricValue(point, 'new', measure)).toBeNull();
    }
    for (const point of referenceTimeline) {
      for (const measure of ['package', 'unit', 'distribution'] as const) {
        const old = referenceMetricValue(point, 'old', measure), next = referenceMetricValue(point, 'new', measure);
        expect(old).toBeGreaterThan(0);
        if (next !== null) expect(next).toBeGreaterThan(0);
      }
    }
    expect(referenceMetricValue(referenceTimeline[0]!, 'old', 'unit')).toBeCloseTo(1.62 / .130);
  });

  it('calculates the final cross-format comparison before rounding and never confuses it with a temporal change', () => {
    expect(referenceFinalComparison.monthDay).toBe('11-30');
    expect(referenceFinalComparison.oldPriceMinor).toBe(149);
    expect(referenceFinalComparison.newPriceMinor).toBe(161);
    expect(referenceFinalComparison.oldUnit).toBeCloseTo(11.4615384615);
    expect(referenceFinalComparison.newUnit).toBeCloseTo(13.4166666667);
    expect(referenceFinalComparison.packageChange).toBeCloseTo(8.0536912752);
    expect(referenceFinalComparison.unitChange).toBeCloseTo(17.0581655481);
    expect(referenceFinalComparison.quantityChange).toBeCloseTo(-7.6923076923);
    expect(referenceFinalComparison.comparisonNote).toContain('deux formats');
  });

  it('carries source, uncertainty and unknown promotion status without manufacturing observations', () => {
    expect(referenceTimelineMeta.status).toContain('HISTORIQUE PUBLIÉE');
    expect(referenceTimelineMeta.source).toContain('Illustration');
    expect(referenceTimelineMeta.yearNote).toContain('Année non documentée');
    expect(referenceTimelineMeta.priceScope).toContain('Prix moyens France');
    expect(referenceTimelineMeta.localStatus).toContain('Aucun relevé local ni collecte nouvelle');
    expect(referenceTimelineMeta.promotionStatus).toBe('unknown');
    expect(referenceTimelineMeta.promotionNote).toContain('non renseignées');
    expect(referenceTimeline.every(point => !('sourceUrl' in point) && !('store' in point) && !('discount' in point))).toBe(true);
  });
});
