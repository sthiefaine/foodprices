import { cities, retailers, stores, products, commodities, collectionRuns } from '@foodprices/data';
import { apiGet, apiSuccess, query, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => { query(request, []); return apiSuccess({
    cities, retailers, candidateStores: stores.length, candidateProducts: products.length,
    nationalCandidates: products.filter(product => !product.mdd).length,
    mddCandidates: products.filter(product => product.mdd).length,
    candidateCommoditySeries: commodities.length, qualifiedStores: 0, qualifiedSeries: 0,
    realObservations: 0, startedCollectionRuns: 0, collectionRuns: collectionRuns.length,
    apiVersion: 'v1', readonly: true,
  }, requestId); });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
