import type { PriceObservation, Product, Store } from '@foodprices/data';
import { calculateUnitPrice, formatMoney, formatUnitPrice } from '@foodprices/domain';

export type PriceRegime = 'regular' | 'payable';
export type ObservationLookup = (productId: string, storeId: string) => PriceObservation | undefined;
export interface ComparisonCell { store: Store; product: Product | undefined; observation: PriceObservation | undefined; priceMinor: number | null; reason: string | null }
export interface ComparisonRow { product: Product; cells: ComparisonCell[]; comparable: boolean }

export function displayPrice(minor: number | null | undefined): string {
  return minor == null ? '—' : formatMoney(minor);
}

export function comparablePrice(product: Product, observation: PriceObservation | undefined, regime: PriceRegime = 'regular'): { priceMinor: number | null; reason: string | null } {
  if (!observation) return { priceMinor: null, reason: 'Pas de donnée' };
  if (observation.productId !== product.id) return { priceMinor: null, reason: 'Référence différente' };
  if (observation.technicalStatus !== 'success') return { priceMinor: null, reason: observation.technicalStatus === 'access-denied' ? 'Accès indisponible' : observation.technicalStatus === 'parse-error' ? 'Lecture à vérifier' : 'Pas encore relevé' };
  if (observation.availability !== 'available') return { priceMinor: null, reason: observation.availability === 'out-of-stock' ? 'Rupture illustrée' : observation.availability === 'not-listed' ? 'Non référencé' : 'Disponibilité inconnue' };
  if (!Number.isFinite(observation.packQuantity) || observation.packQuantity <= 0) return { priceMinor: null, reason: 'Quantité à vérifier' };
  if (observation.packUnit !== product.quantityUnit || observation.packQuantity !== product.quantity) return { priceMinor: null, reason: 'Conditionnement différent' };
  const productBasis = product.quantityBasis ?? (product.quantityUnit === 'piece' ? 'COUNT' : 'NET');
  const observedBasis = observation.quantityBasis ?? productBasis;
  if (observedBasis !== productBasis || (productBasis === 'DRAINED' && (product.drainedQuantity == null || observation.drainedQuantity == null || observation.drainedQuantity <= 0 || observation.drainedQuantity > observation.packQuantity || observation.drainedQuantity !== product.drainedQuantity))) return { priceMinor: null, reason: 'Base de quantité différente' };
  const priceMinor = regime === 'regular' ? observation.regularPriceMinor : observation.priceMinor;
  if (regime === 'payable' && observation.promoLabel) return { priceMinor: null, reason: 'Conditions promotionnelles à qualifier' };
  if (priceMinor == null) return { priceMinor: null, reason: regime === 'regular' ? 'Prix ordinaire inconnu' : 'Prix manquant' };
  if (!Number.isSafeInteger(priceMinor) || priceMinor < 0) return { priceMinor: null, reason: 'Prix à vérifier' };
  return { priceMinor, reason: null };
}

/** A reference is comparable only when every selected context has the same observed pack. */
export function buildComparisonRows(products: Product[], stores: Store[], lookup: ObservationLookup, regime: PriceRegime = 'regular'): ComparisonRow[] {
  return products.map((product) => {
    const cells = stores.map((store) => {
      const observation = lookup(product.id, store.id);
      const result = observation && observation.storeId !== store.id ? { priceMinor: null, reason: 'Contexte de magasin différent' } : comparablePrice(product, observation, regime);
      return { store, product, observation, ...result };
    });
    const sameDate = new Set(cells.flatMap((cell) => cell.observation ? [cell.observation.date.slice(0, 10)] : [])).size <= 1;
    return { product, cells, comparable: stores.length >= 2 && sameDate && cells.every((cell) => cell.priceMinor !== null) };
  });
}

/** Totals always use one common set. Missing values are never replaced with zero. */
export function commonBasketTotals(rows: ComparisonRow[], stores: Store[]): { commonRows: ComparisonRow[]; totals: number[]; comparableCount: number } {
  const commonRows = rows.filter((row) => row.comparable);
  const totals = stores.map((_, index) => commonRows.reduce((total, row) => total + row.cells[index]!.priceMinor!, 0));
  return { commonRows, totals, comparableCount: commonRows.length };
}

export function equivalentMdd(product: Product, retailerId: Store['retailerId'], catalogue: Product[]): Product | undefined {
  return catalogue.find((candidate) => candidate.mdd && candidate.retailerId === retailerId && candidate.name === product.name && candidate.category === product.category && candidate.quantity === product.quantity && candidate.quantityUnit === product.quantityUnit && candidate.quantityBasis === product.quantityBasis && candidate.drainedQuantity === product.drainedQuantity);
}

export function displayUnitPrice(product: Product, observation: PriceObservation | undefined, regime: PriceRegime = 'regular'): string {
  const { priceMinor } = comparablePrice(product, observation, regime);
  if (priceMinor == null || !observation) return '—';
  const unitPrice = calculateUnitPrice({ priceMinor, quantity: observation.packQuantity, quantityUnit: observation.packUnit, basis: observation.quantityBasis ?? product.quantityBasis, drainedQuantity: observation.drainedQuantity ?? product.drainedQuantity });
  return `${formatUnitPrice(unitPrice)}${unitPrice.basis === 'DRAINED' ? ' égoutté' : ''}`;
}

export function numericUnitPrice(product: Product, observation: PriceObservation, regime: PriceRegime = 'regular'): number | null {
  const { priceMinor } = comparablePrice(product, observation, regime);
  if (priceMinor == null) return null;
  return Number(calculateUnitPrice({ priceMinor, quantity: observation.packQuantity, quantityUnit: observation.packUnit, basis: observation.quantityBasis ?? product.quantityBasis, drainedQuantity: observation.drainedQuantity ?? product.drainedQuantity }).value);
}

export function channelLabel(channel: Store['channel']): string {
  return channel === 'drive' ? 'Drive' : channel === 'retrait-pieton' ? 'Retrait piéton' : 'Retrait en magasin';
}

export function dateLabel(date: string, short = false): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: short ? 'short' : 'long', ...(short ? {} : { year: 'numeric' }), timeZone: 'Europe/Paris' }).format(new Date(date));
}
