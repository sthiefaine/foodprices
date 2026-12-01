import { apiGet, apiSuccess, query, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => { query(request, []); return apiSuccess({
    name: 'foodprices', version: 'v1', readonly: true,
    links: { metadata: '/api/v1/metadata', products: '/api/v1/products', stores: '/api/v1/stores', observations: '/api/v1/observations', commoditySeries: '/api/v1/commodity-series', comparisons: '/api/v1/comparisons?city=montpellier', collectionConfigurations: '/api/v1/collection-runs', alerts: '/api/v1/alerts' },
    limits: { pageSize: 200, contexts: 15, productReferences: 200, retailRangeDays: 366 },
  }, requestId); });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
