import { observations } from '@foodprices/data';
import { apiGet, apiSuccess, query, textParam, requireProduct, requireStore, dateRange, paginate, observationDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => {
    const params = query(request, ['product', 'store', 'from', 'to', 'page', 'limit']);
    const productId = textParam(params, 'product', 128); const storeId = textParam(params, 'store', 128);
    const product = productId ? requireProduct(productId) : undefined;
    if (storeId) requireStore(storeId);
    const range = dateRange(params);
    const selected = observations.filter(observation => (!product || observation.productId === product.id) && (!storeId || observation.storeId === storeId) && range.contains(observation.date))
      .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
    const result = paginate(selected, params);
    return apiSuccess(result.items.map(observationDto), requestId, { pagination: result.pagination, range: { from: range.from, to: range.to }, fixtureResolution: 'month-end' });
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
