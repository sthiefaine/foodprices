import { getProductHistory } from '@foodprices/data';
import { ApiError, apiGet, apiSuccess, query, textParam, requireProduct, requireStore, dateRange, observationDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return apiGet(async requestId => {
    const params = query(request, ['store', 'from', 'to']);
    const product = requireProduct((await context.params).id);
    const store = textParam(params, 'store', 128);
    if (!store) throw new ApiError(400, 'STORE_REQUIRED', 'Un magasin précis est obligatoire pour une série de prix.');
    requireStore(store); const range = dateRange(params);
    const data = getProductHistory(product.id, store).filter(item => range.contains(item.date)).map(observationDto);
    return apiSuccess({ productId: product.id, storeId: store, points: data, resolution: 'monthly-demonstration', interpolated: false }, requestId, { range: { from: range.from, to: range.to } });
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
