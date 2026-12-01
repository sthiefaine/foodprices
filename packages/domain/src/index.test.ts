import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import { assessFormatChange, calculateLoyaltyOffer, calculateMultiBuy, calculatePackQuantity, calculatePercentageChange, calculateUnitPrice, compareUnitPrices, formatMoney, normalizeQuantity, toBase100 } from './index';

describe('exact unit prices', () => {
  it('reproduces the documented chips example without rounding intermediate prices', () => {
    const oldPrice = calculateUnitPrice({ priceMinor: 149, quantity: '130', quantityUnit: 'g' });
    const newPrice = calculateUnitPrice({ priceMinor: 161, quantity: '120', quantityUnit: 'g' });
    const result = compareUnitPrices(oldPrice, newPrice);
    expect(oldPrice.value).toBe('11.4615384615384615384615');
    expect(newPrice.value).toBe('13.4166666666666666666667');
    expect(new Decimal(result.percentageChange).minus('17.0581655480984340044743').abs().lt('0.000000000000000001')).toBe(true);
    expect(result.direction).toBe('increase');
  });

  it('keeps quantity normalization exact and sums multi-packs', () => {
    expect(normalizeQuantity('0.125', 'kg')).toEqual({ value: '125', unit: 'g', dimension: 'MASS' });
    expect(calculatePackQuantity(4, '125', 'g').value).toBe('500');
    expect(calculateUnitPrice({ priceMinor: 200, quantity: calculatePackQuantity(4, 125, 'g').value, quantityUnit: 'g' }).value).toBe('4');
    expect(calculatePackQuantity(6, '1', 'L').value).toBe('6000');
  });

  it('produces equal results for equivalent mass and volume units', () => {
    expect(calculateUnitPrice({ priceMinor: 350, quantity: '0.5', quantityUnit: 'kg' }).value).toBe(calculateUnitPrice({ priceMinor: 350, quantity: '500', quantityUnit: 'g' }).value);
    expect(calculateUnitPrice({ priceMinor: 350, quantity: '0.5', quantityUnit: 'L' }).value).toBe(calculateUnitPrice({ priceMinor: 350, quantity: '500', quantityUnit: 'ml' }).value);
  });

  it('rejects comparing an oil mass price to its volume price', () => {
    const mass = calculateUnitPrice({ priceMinor: 400, quantity: 1, quantityUnit: 'kg' });
    const volume = calculateUnitPrice({ priceMinor: 400, quantity: 1, quantityUnit: 'L' });
    expect(() => compareUnitPrices(mass, volume)).toThrow(/dimensions/);
  });

  it('keeps drained and net mass as distinct bases', () => {
    const net = calculateUnitPrice({ priceMinor: 200, quantity: 400, quantityUnit: 'g' });
    const drained = calculateUnitPrice({ priceMinor: 200, quantity: 400, drainedQuantity: 250, quantityUnit: 'g', basis: 'DRAINED' });
    expect(net.value).toBe('5');
    expect(drained.value).toBe('8');
    expect(() => compareUnitPrices(net, drained)).toThrow();
    expect(() => calculateUnitPrice({ priceMinor: 200, quantity: 400, quantityUnit: 'g', basis: 'DRAINED' })).toThrow();
    expect(() => calculateUnitPrice({ priceMinor: 200, quantity: 400, drainedQuantity: 450, quantityUnit: 'g', basis: 'DRAINED' })).toThrow();
  });

  it.each([0, -1, NaN, Infinity, 'not-a-quantity'])('rejects invalid quantity %s', (quantity) => {
    expect(() => calculateUnitPrice({ priceMinor: 100, quantity, quantityUnit: 'g' })).toThrow();
  });

  it('does not turn unknown price, fractional cents or pieces into valid values', () => {
    expect(() => calculateUnitPrice({ priceMinor: null as unknown as number, quantity: 100, quantityUnit: 'g' })).toThrow();
    expect(() => calculateUnitPrice({ priceMinor: 100.5, quantity: 100, quantityUnit: 'g' })).toThrow();
    expect(() => normalizeQuantity('1.5', 'piece')).toThrow();
    expect(() => calculatePackQuantity(0, 125, 'g')).toThrow();
    expect(() => calculatePercentageChange('0', '2')).toThrow();
  });

  it('formats the largest safe cent integer without losing its final cent', () => {
    expect(formatMoney(Number.MAX_SAFE_INTEGER).replace(/\s/g, ' ')).toBe('90 071 992 547 409,91 €');
  });
});

describe('conditional payments', () => {
  it('retains the required basket quantity for a three-for-two promotion', () => {
    expect(calculateMultiBuy(200, 3, 2)).toEqual({ minimumQuantity: 3, chargedQuantity: 2, totalPayableMinor: 400, conditionalPerItemMinor: '133.333333333333333333333', currency: 'EUR', conditional: true });
  });

  it('does not deduct deferred loyalty credit from the payment', () => {
    expect(calculateLoyaltyOffer(200, 40)).toEqual({ payableMinor: 200, deferredCreditMinor: 40, currency: 'EUR' });
    expect(() => calculateLoyaltyOffer(200, 201)).toThrow();
    expect(() => calculateMultiBuy(200, 2, 3)).toThrow();
  });
});

describe('base 100 and format evidence', () => {
  const before = { quantity: 130, quantityUnit: 'g' as const, priceMinor: 149, evidenceRecorded: true, salesContextId: 'store-one-drive', priceRegime: 'regular' };
  const after = { quantity: 120, quantityUnit: 'g' as const, priceMinor: 161, evidenceRecorded: true, salesContextId: 'store-one-drive', priceRegime: 'regular' };
  const baseInput = { previous: before, current: after, sameProductLine: true, sameRecipe: true, replacementConfirmed: true, reviewerValidated: true };

  it('requires a positive base and preserves a genuine zero observation', () => {
    expect(toBase100('120', '100')).toBe('120');
    expect(toBase100('0', '100')).toBe('0');
    expect(() => toBase100('2', '0')).toThrow();
  });

  it('requires dated evidence and human validation before publication', () => {
    expect(assessFormatChange(baseInput)).toMatchObject({ status: 'validated', canPublishContentChange: true, canPublishUnitPriceChange: true, hasContentReduction: true, hasUnitPriceIncrease: true });
    expect(assessFormatChange({ ...baseInput, reviewerValidated: false })).toMatchObject({ status: 'probable', canPublishContentChange: false });
    expect(assessFormatChange({ ...baseInput, previous: { ...before, evidenceRecorded: false } })).toMatchObject({ status: 'candidate', canPublishContentChange: false });
  });

  it('does not infer replacement from two coexisting sizes or a new recipe', () => {
    expect(assessFormatChange({ ...baseInput, coexistingFormats: true }).status).toBe('rejected');
    expect(assessFormatChange({ ...baseInput, sameRecipe: false }).status).toBe('rejected');
    expect(assessFormatChange({ ...baseInput, replacementConfirmed: false }).status).toBe('candidate');
  });

  it('can confirm a content decrease without making an unproved price claim', () => {
    expect(assessFormatChange({ ...baseInput, current: { ...after, priceMinor: null } })).toMatchObject({ status: 'validated', canPublishContentChange: true, canPublishUnitPriceChange: false, unitPriceChangePercent: null });
    expect(assessFormatChange({ ...baseInput, current: { ...after, salesContextId: 'another-store' } }).canPublishUnitPriceChange).toBe(false);
    expect(assessFormatChange({ ...baseInput, current: { ...after, priceRegime: 'loyalty' } }).canPublishUnitPriceChange).toBe(false);
  });
});
