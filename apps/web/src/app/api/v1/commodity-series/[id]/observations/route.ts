import { getCommodity } from '@foodprices/data';
import { ApiError, apiGet, apiSuccess, query, dateRange, paginate, commodityDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return apiGet(async requestId => {
    const params = query(request, ['from', 'to', 'page', 'limit']);
    const commodity = getCommodity((await context.params).id);
    if (!commodity) throw new ApiError(404, 'COMMODITY_NOT_FOUND', 'Cet indicateur ne figure pas dans le registre candidat.');
    const range = dateRange(params, 7440);
    const result = paginate(commodity.data.filter(point => range.contains(point.date)), params);
    return apiSuccess({ series: commodityDto(commodity), observations: result.items.map(point => ({ period: point.date, value: String(point.value), unit: commodity.nativeUnit, currency: commodity.currency, isDemo: true, sourcePublishedAt: null, acquiredAt: null, vintage: 'synthetic-fixture', qualified: false })) }, requestId, { pagination: result.pagination, range: { from: range.from, to: range.to }, interpolated: false });
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
