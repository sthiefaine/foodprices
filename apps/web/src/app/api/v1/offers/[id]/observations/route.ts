import { getProductHistory } from '@foodprices/data';
import { ApiError, apiGet, apiSuccess, query, requireProduct, requireStore, dateRange, paginate, observationDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return apiGet(async requestId => {
    const [storeId, productId, extra] = (await context.params).id.split('::');
    if (!storeId || !productId || extra !== undefined) throw new ApiError(400, 'INVALID_OFFER_ID', 'L’identifiant de l’offre n’est pas reconnu.');
    requireStore(storeId); const product = requireProduct(productId);
    const params = query(request, ['from', 'to', 'page', 'limit']); const range = dateRange(params);
    const result = paginate(getProductHistory(product.id, storeId).filter(item => range.contains(item.date)), params);
    return apiSuccess(result.items.map(observationDto), requestId, { pagination: result.pagination, range: { from: range.from, to: range.to } });
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
