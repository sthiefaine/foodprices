import Decimal from 'decimal.js';

/** Calculations never round money through a JavaScript floating-point intermediate. */
const Exact = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
export type DecimalInput = string | number;
export type InputQuantityUnit = 'g' | 'kg' | 'ml' | 'l' | 'L' | 'piece';
export type CanonicalQuantityUnit = 'g' | 'ml' | 'piece';
export type PriceBasis = 'NET' | 'DRAINED' | 'COUNT';
export type Denominator = 'kg' | 'L' | 'pièce';

export class DomainError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

function decimal(value: DecimalInput, label: string): Decimal {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new DomainError('INVALID_NUMBER', `${label} doit être un nombre fini.`);
  }
  if (typeof value === 'string' && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())) {
    throw new DomainError('INVALID_NUMBER', `${label} doit être un nombre décimal.`);
  }
  let result: Decimal;
  try { result = new Exact(typeof value === 'string' ? value.trim() : value); }
  catch { throw new DomainError('INVALID_NUMBER', `${label} doit être un nombre décimal.`); }
  if (!result.isFinite()) throw new DomainError('INVALID_NUMBER', `${label} doit être fini.`);
  return result;
}

function positive(value: DecimalInput, label: string): Decimal {
  const result = decimal(value, label);
  if (!result.greaterThan(0)) throw new DomainError('INVALID_QUANTITY', `${label} doit être strictement positif.`);
  return result;
}

function minorMoney(value: number, label = 'Le prix'): Decimal {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new DomainError('INVALID_PRICE', `${label} doit être un entier positif ou nul en centimes.`);
  }
  return new Exact(value);
}

function currencyCode(value = 'EUR'): string {
  if (!/^[A-Z]{3}$/.test(value)) throw new DomainError('INVALID_CURRENCY', 'La devise doit être un code de trois lettres majuscules.');
  return value;
}

function output(value: Decimal): string {
  return value.toSignificantDigits(24).toFixed();
}

export interface NormalizedQuantity {
  value: string;
  unit: CanonicalQuantityUnit;
  dimension: 'MASS' | 'VOLUME' | 'COUNT';
}

export function normalizeQuantity(value: DecimalInput, unit: InputQuantityUnit): NormalizedQuantity {
  let amount = positive(value, 'La quantité');
  switch (unit) {
    case 'kg': amount = amount.mul(1000); return { value: output(amount), unit: 'g', dimension: 'MASS' };
    case 'g': return { value: output(amount), unit: 'g', dimension: 'MASS' };
    case 'l': case 'L': amount = amount.mul(1000); return { value: output(amount), unit: 'ml', dimension: 'VOLUME' };
    case 'ml': return { value: output(amount), unit: 'ml', dimension: 'VOLUME' };
    case 'piece':
      if (!amount.isInteger()) throw new DomainError('INVALID_COUNT', 'Le nombre de pièces doit être entier.');
      return { value: output(amount), unit: 'piece', dimension: 'COUNT' };
    default: throw new DomainError('UNSUPPORTED_UNIT', 'Cette unité n’est pas prise en charge.');
  }
}

export function calculatePackQuantity(count: number, perUnit: DecimalInput, unit: InputQuantityUnit): NormalizedQuantity {
  if (!Number.isSafeInteger(count) || count <= 0) throw new DomainError('INVALID_COUNT', 'Le nombre d’unités du lot doit être un entier positif.');
  const normalized = normalizeQuantity(perUnit, unit);
  return { ...normalized, value: output(new Exact(normalized.value).mul(count)) };
}

export interface UnitPriceInput {
  priceMinor: number;
  quantity: DecimalInput;
  quantityUnit: InputQuantityUnit;
  currency?: string;
  basis?: PriceBasis;
  /** Same physical unit as quantity; required when basis is DRAINED. */
  drainedQuantity?: DecimalInput;
}

export interface UnitPrice {
  value: string;
  currency: string;
  denominator: Denominator;
  unit: string;
  basis: PriceBasis;
  quantityUsed: NormalizedQuantity;
}

export function calculateUnitPrice(input: UnitPriceInput): UnitPrice {
  const price = minorMoney(input.priceMinor).div(100);
  const currency = currencyCode(input.currency);
  const net = normalizeQuantity(input.quantity, input.quantityUnit);
  const basis = input.basis ?? (net.dimension === 'COUNT' ? 'COUNT' : 'NET');
  if (!['NET', 'DRAINED', 'COUNT'].includes(basis)) throw new DomainError('INVALID_BASIS', 'La base de comparaison est inconnue.');
  if ((net.dimension === 'COUNT') !== (basis === 'COUNT')) {
    throw new DomainError('INCOMPATIBLE_BASIS', 'La base de comparaison doit correspondre à la dimension du produit.');
  }
  let quantityUsed = net;
  if (basis === 'DRAINED') {
    if (net.dimension !== 'MASS' || input.drainedQuantity === undefined) {
      throw new DomainError('MISSING_DRAINED_QUANTITY', 'Le poids égoutté documenté est obligatoire pour cette base.');
    }
    quantityUsed = normalizeQuantity(input.drainedQuantity, input.quantityUnit);
    if (new Exact(quantityUsed.value).greaterThan(net.value)) {
      throw new DomainError('INVALID_DRAINED_QUANTITY', 'Le poids égoutté ne peut pas dépasser le poids net.');
    }
  }
  const denominator: Denominator = net.dimension === 'MASS' ? 'kg' : net.dimension === 'VOLUME' ? 'L' : 'pièce';
  const divisor = new Exact(quantityUsed.value).div(net.dimension === 'COUNT' ? 1 : 1000);
  return { value: output(price.div(divisor)), currency, denominator, unit: `${currency}/${denominator}`, basis, quantityUsed };
}

export function calculatePercentageChange(previous: DecimalInput, current: DecimalInput): string {
  const before = positive(previous, 'La valeur de référence');
  const after = decimal(current, 'La nouvelle valeur');
  if (after.isNegative()) throw new DomainError('INVALID_NUMBER', 'La nouvelle valeur ne peut pas être négative.');
  return output(after.minus(before).div(before).mul(100));
}

export function compareUnitPrices(previous: UnitPrice, current: UnitPrice): { percentageChange: string; absoluteChange: string; direction: 'increase' | 'decrease' | 'stable' } {
  if (previous.currency !== current.currency || previous.denominator !== current.denominator || previous.basis !== current.basis) {
    throw new DomainError('INCOMPARABLE_PRICES', 'Les devises, dimensions et bases doivent être identiques.');
  }
  const before = positive(previous.value, 'Le prix unitaire de référence');
  const after = decimal(current.value, 'Le nouveau prix unitaire');
  if (after.isNegative()) throw new DomainError('INVALID_PRICE', 'Un prix unitaire ne peut pas être négatif.');
  const change = after.minus(before);
  return {
    percentageChange: calculatePercentageChange(output(before), output(after)),
    absoluteChange: output(change),
    direction: change.isZero() ? 'stable' : change.isPositive() ? 'increase' : 'decrease',
  };
}

export interface MultiBuyResult {
  minimumQuantity: number;
  chargedQuantity: number;
  totalPayableMinor: number;
  conditionalPerItemMinor: string;
  currency: string;
  conditional: true;
}

/** A three-for-two offer is conditional; its decimal average is not a single-item selling price. */
export function calculateMultiBuy(unitPriceMinor: number, minimumQuantity: number, chargedQuantity: number, currency = 'EUR'): MultiBuyResult {
  const price = minorMoney(unitPriceMinor);
  if (!Number.isSafeInteger(minimumQuantity) || !Number.isSafeInteger(chargedQuantity) || minimumQuantity <= 0 || chargedQuantity <= 0 || chargedQuantity > minimumQuantity) {
    throw new DomainError('INVALID_MULTIBUY', 'Les quantités du lot promotionnel sont incohérentes.');
  }
  const total = price.mul(chargedQuantity);
  if (total.greaterThan(Number.MAX_SAFE_INTEGER)) throw new DomainError('PRICE_OVERFLOW', 'Le montant total dépasse la précision entière autorisée.');
  return { minimumQuantity, chargedQuantity, totalPayableMinor: total.toNumber(), conditionalPerItemMinor: output(total.div(minimumQuantity)), currency: currencyCode(currency), conditional: true };
}

export function calculateLoyaltyOffer(payableMinor: number, creditMinor: number, currency = 'EUR'): { payableMinor: number; deferredCreditMinor: number; currency: string } {
  const payable = minorMoney(payableMinor);
  const credit = minorMoney(creditMinor, 'L’avantage fidélité');
  if (credit.greaterThan(payable)) throw new DomainError('INVALID_LOYALTY_CREDIT', 'L’avantage fidélité ne peut pas dépasser le paiement pour ce produit.');
  return { payableMinor, deferredCreditMinor: creditMinor, currency: currencyCode(currency) };
}

export function toBase100(value: DecimalInput, reference: DecimalInput): string {
  const current = decimal(value, 'La valeur');
  if (current.isNegative()) throw new DomainError('INVALID_NUMBER', 'La valeur ne peut pas être négative.');
  return output(current.div(positive(reference, 'La référence')).mul(100));
}

export interface FormatSnapshot {
  quantity: DecimalInput;
  quantityUnit: InputQuantityUnit;
  priceMinor?: number | null;
  evidenceRecorded: boolean;
  salesContextId?: string;
  priceRegime?: string;
}

export interface FormatAssessmentInput {
  previous: FormatSnapshot;
  current: FormatSnapshot;
  sameProductLine: boolean;
  sameRecipe: boolean;
  replacementConfirmed: boolean;
  coexistingFormats?: boolean;
  reviewerValidated?: boolean;
}

export interface FormatAssessment {
  status: 'candidate' | 'probable' | 'validated' | 'rejected';
  reasons: string[];
  quantityChangePercent: string | null;
  unitPriceChangePercent: string | null;
  hasContentReduction: boolean;
  hasUnitPriceIncrease: boolean | null;
  canPublishContentChange: boolean;
  canPublishUnitPriceChange: boolean;
}

/** Quantity reduction, replacement and price inflation are deliberately separate conclusions. */
export function assessFormatChange(input: FormatAssessmentInput): FormatAssessment {
  const before = normalizeQuantity(input.previous.quantity, input.previous.quantityUnit);
  const after = normalizeQuantity(input.current.quantity, input.current.quantityUnit);
  const rejected = (reason: string): FormatAssessment => ({ status: 'rejected', reasons: [reason], quantityChangePercent: null, unitPriceChangePercent: null, hasContentReduction: false, hasUnitPriceIncrease: null, canPublishContentChange: false, canPublishUnitPriceChange: false });
  if (before.dimension !== after.dimension) return rejected('incompatible_dimensions');
  if (!input.sameProductLine) return rejected('different_product_line');
  if (!input.sameRecipe) return rejected('recipe_changed');
  if (input.coexistingFormats) return rejected('coexisting_formats');
  const change = calculatePercentageChange(before.value, after.value);
  if (!new Exact(change).isNegative()) return rejected('no_content_reduction');
  const evidence = input.previous.evidenceRecorded && input.current.evidenceRecorded;
  const reasons: string[] = [];
  if (!evidence) reasons.push('missing_historical_evidence');
  if (!input.replacementConfirmed) reasons.push('replacement_not_confirmed');
  if (!input.reviewerValidated) reasons.push('human_review_required');
  const canPublishContentChange = evidence && input.replacementConfirmed && !!input.reviewerValidated;
  const sameContext = !!input.previous.salesContextId && input.previous.salesContextId === input.current.salesContextId;
  const samePriceRegime = !!input.previous.priceRegime && input.previous.priceRegime === input.current.priceRegime;
  let unitPriceChangePercent: string | null = null;
  const oldPrice = input.previous.priceMinor;
  const newPrice = input.current.priceMinor;
  if (sameContext && samePriceRegime && oldPrice != null && newPrice != null) {
    if (oldPrice > 0) {
      unitPriceChangePercent = compareUnitPrices(
        calculateUnitPrice({ priceMinor: oldPrice, quantity: before.value, quantityUnit: before.unit }),
        calculateUnitPrice({ priceMinor: newPrice, quantity: after.value, quantityUnit: after.unit }),
      ).percentageChange;
    } else {
      minorMoney(oldPrice); minorMoney(newPrice);
      reasons.push('zero_reference_price');
    }
  } else reasons.push('prices_not_comparable');
  return {
    status: canPublishContentChange ? 'validated' : evidence && input.replacementConfirmed ? 'probable' : 'candidate',
    reasons,
    quantityChangePercent: change,
    unitPriceChangePercent,
    hasContentReduction: true,
    hasUnitPriceIncrease: unitPriceChangePercent === null ? null : new Exact(unitPriceChangePercent).isPositive(),
    canPublishContentChange,
    canPublishUnitPriceChange: canPublishContentChange && unitPriceChangePercent !== null,
  };
}

export function formatMoney(priceMinor: number, currency = 'EUR', locale = 'fr-FR'): string {
  const value = minorMoney(priceMinor).div(100).toFixed(2);
  const [integer, fraction = '00'] = value.split('.');
  const grouped = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(BigInt(integer ?? '0'));
  return new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode(currency), minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .formatToParts(0)
    .map(part => part.type === 'integer' ? grouped : part.type === 'fraction' ? fraction : part.value)
    .join('');
}

export function formatUnitPrice(price: UnitPrice, fractionDigits = 2, locale = 'fr-FR'): string {
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 8) throw new DomainError('INVALID_PRECISION', 'La précision d’affichage doit être comprise entre 0 et 8.');
  const amount = decimal(price.value, 'Le prix unitaire');
  if (amount.isNegative()) throw new DomainError('INVALID_PRICE', 'Le prix unitaire ne peut pas être négatif.');
  const [integer, fraction] = amount.toFixed(fractionDigits).split('.');
  const grouped = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(BigInt(integer ?? '0'));
  const separator = new Intl.NumberFormat(locale).formatToParts(1.1).find(part => part.type === 'decimal')?.value ?? '.';
  return `${grouped}${fraction === undefined ? '' : separator + fraction}\u00a0${price.currency === 'EUR' ? '€' : price.currency}/${price.denominator}`;
}
