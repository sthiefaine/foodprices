export type QualificationStatus = 'candidate' | 'qualified' | 'suspended';
export type SalesChannel = 'drive' | 'retrait-pieton' | 'retrait-magasin' | 'delivery' | 'shelf';
export interface SalesContext {
  id: string;
  storeId: string;
  retailerId: string;
  channel: SalesChannel;
  sourceUrl: string;
  supplierId?: string;
  catalogueId?: string;
}
export interface Qualification {
  status: QualificationStatus;
  checkedAt: string;
  contextId: string;
  method: 'not-qualified' | 'documented-api' | 'structured-http' | 'documented-import';
  reason: string;
  accessConditionsChecked: boolean;
  contextVerified: boolean;
}
export interface ProductQuery { text: string; gtin?: string }
export interface ProductCandidate {
  sourceProductId: string;
  name: string;
  sourceUrl: string;
  gtin?: string;
}
export interface ProductBinding {
  offerId: string;
  sourceProductId: string;
  packVersionId: string;
  sourceUrl: string;
  gtin?: string;
}
export type Availability = 'available' | 'out-of-stock' | 'not-listed' | 'unknown';
export type CollectionStatus = 'success' | 'access-denied' | 'context-mismatch' | 'parse-error' | 'network-error' | 'not-attempted';
export interface ProofReference {
  sha256: string;
  storageKey: string;
  sourceUrl: string;
  acquiredAt: string;
  parserVersion: string;
}
export interface NormalizedObservation {
  offerId: string;
  packVersionId: string;
  salesContextId: string;
  observedAt: string;
  acquiredAt: string;
  payableMinor: number;
  regularMinor: number | null;
  currency: 'EUR';
  quantity: { value: string; unit: 'g' | 'ml' | 'piece'; basis: 'net' | 'drained' | 'count' };
  availability: 'available';
  proof: ProofReference;
  isDemo: false;
}
export interface ObservationResult {
  offerId: string;
  salesContextId: string;
  technicalStatus: CollectionStatus;
  availability: Availability;
  reason?: string;
  observation?: NormalizedObservation;
}
export interface RetailerAdapter {
  readonly id: string;
  qualify(context: SalesContext): Promise<Qualification>;
  discover(context: SalesContext, query: ProductQuery): Promise<ProductCandidate[]>;
  collect(context: SalesContext, bindings: ProductBinding[]): AsyncIterable<ObservationResult>;
}
export class QualificationRequiredError extends Error {
  readonly code = 'SOURCE_NOT_QUALIFIED';
  constructor(readonly sourceId: string) {
    super(`La source ${sourceId} doit être qualifiée avant toute collecte.`);
    this.name = 'QualificationRequiredError';
  }
}
