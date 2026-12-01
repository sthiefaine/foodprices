import { stores } from '@foodprices/data';
import { apiGet, apiSuccess, query, cityParam, retailerParam, enumParam, paginate, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => {
    const params = query(request, ['city', 'retailer', 'phase', 'page', 'limit']);
    const city = cityParam(params); const retailer = retailerParam(params); const phase = enumParam(params, 'phase', ['core', 'extension'] as const);
    const result = paginate(stores.filter(store => (!city || store.cityId === city) && (!retailer || store.retailerId === retailer) && (!phase || store.phase === phase)), params);
    return apiSuccess(result.items, requestId, { pagination: result.pagination });
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
