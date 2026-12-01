import { getCommodity, products } from '@foodprices/data';
import { ApiError, apiGet, apiSuccess, query, commodityDto, productDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return apiGet(async requestId => {
    query(request, []); const { id } = await context.params; const commodity = getCommodity(id);
    if (!commodity) throw new ApiError(404, 'COMMODITY_NOT_FOUND', 'Cet indicateur ne figure pas dans le registre candidat.');
    return apiSuccess({ ...commodityDto(commodity), relatedProducts: products.filter(product => !product.mdd && product.commodityIds.includes(id)).map(productDto) }, requestId);
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
