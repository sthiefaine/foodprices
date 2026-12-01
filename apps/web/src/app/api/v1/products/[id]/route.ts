import { getProductOffers } from '@foodprices/data';
import { apiGet, apiSuccess, query, cityParam, requireProduct, productDto, observationDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return apiGet(async requestId => {
    const { id } = await context.params;
    const params = query(request, ['city']);
    const product = requireProduct(id);
    return apiSuccess({ ...productDto(product), offers: getProductOffers(product.id, cityParam(params)).map(({ store, observation }) => ({ store, observation: observationDto(observation) })) }, requestId);
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
