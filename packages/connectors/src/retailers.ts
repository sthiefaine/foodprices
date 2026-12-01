import { QualificationRequiredError, type ProductBinding, type ProductQuery, type RetailerAdapter, type SalesContext, type Qualification, type ObservationResult } from './contracts';

/** Candidate metadata is not a working price API or an authorization to automate. */
export const retailerSources = [
  { id: 'carrefour', name: 'Carrefour', sourceUrl: 'https://www.carrefour.fr/conditions-generales-ventes' },
  { id: 'leclerc', name: 'E.Leclerc', sourceUrl: 'https://www.leclercdrive.fr/' },
  { id: 'auchan', name: 'Auchan', sourceUrl: 'https://www.auchan.fr/cgv/ep-cgv' },
  { id: 'u', name: 'Courses U', sourceUrl: 'https://www.coursesu.com/faq.html' },
  { id: 'monoprix', name: 'Monoprix', sourceUrl: 'https://www.monoprix.fr/conditions-generales-de-vente-courses-alimentaires.html' },
] as const;

export class UnqualifiedRetailerAdapter implements RetailerAdapter {
  constructor(readonly id: string) {}
  async qualify(context: SalesContext): Promise<Qualification> {
    if (context.retailerId !== this.id) {
      return { status: 'suspended', checkedAt: new Date().toISOString(), contextId: context.id, method: 'not-qualified', reason: 'Enseigne du contexte incompatible avec le connecteur.', accessConditionsChecked: false, contextVerified: false };
    }
    return {
      status: 'candidate', checkedAt: new Date().toISOString(), contextId: context.id,
      method: 'not-qualified', reason: 'Aucun accès marchand, catalogue local ou méthode de collecte n’a encore été qualifié.',
      accessConditionsChecked: false, contextVerified: false,
    };
  }
  async discover(_context: SalesContext, _query: ProductQuery): Promise<never> {
    throw new QualificationRequiredError(this.id);
  }
  async *collect(context: SalesContext, bindings: ProductBinding[]): AsyncIterable<ObservationResult> {
    const qualification = await this.qualify(context);
    for (const binding of bindings) {
      yield {
        offerId: binding.offerId, salesContextId: context.id,
        technicalStatus: qualification.status === 'suspended' ? 'context-mismatch' : 'access-denied',
        availability: 'unknown', reason: qualification.reason,
      };
    }
  }
}

export const retailerAdapters: ReadonlyMap<string, RetailerAdapter> = new Map(
  retailerSources.map((source) => [source.id, new UnqualifiedRetailerAdapter(source.id)]),
);

export function getRetailerAdapter(id: string): RetailerAdapter {
  const adapter = retailerAdapters.get(id);
  if (!adapter) throw new QualificationRequiredError(id);
  return adapter;
}
