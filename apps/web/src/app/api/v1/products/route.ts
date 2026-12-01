import { filterProducts, products } from '@foodprices/data';
import { apiGet, apiSuccess, cityParam, retailerParam, enumParam, textParam, query, paginate, productDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => {
    const params = query(request, ['q', 'city', 'retailer', 'category', 'mdd', 'page', 'limit']);
    const mdd = enumParam(params, 'mdd', ['true', 'false'] as const);
    const matches = filterProducts({ city: cityParam(params), retailer: retailerParam(params),
      category: enumParam(params, 'category', [...new Set(products.map(product => product.category))]),
      query: textParam(params, 'q'), mdd: mdd === undefined ? undefined : mdd === 'true' });
    const result = paginate(matches, params);
    return apiSuccess(result.items.map(productDto), requestId, { pagination: result.pagination });
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
