import { stores, products } from '@foodprices/data';
import { ApiError, apiGet, apiSuccess, query, cityParam, csvParam, comparisonData, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => {
    const params = query(request, ['city', 'contexts', 'products']); const city = cityParam(params);
    const contexts = csvParam(params, 'contexts', 15) ?? (city ? stores.filter(store => store.cityId === city && store.phase === 'core').map(store => store.id) : undefined);
    if (!contexts) throw new ApiError(400, 'CONTEXTS_REQUIRED', 'Indiquez une ville ou au moins deux contextes de vente précis.');
    if (city && contexts.some(id => stores.find(store => store.id === id)?.cityId !== city)) throw new ApiError(400, 'CONTEXT_CITY_MISMATCH', 'Tous les contextes doivent appartenir à la zone sélectionnée.');
    const productIds = csvParam(params, 'products', 200) ?? products.filter(product => product.pilot && !product.mdd).map(product => product.id);
    return apiSuccess(comparisonData(contexts, productIds), requestId);
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
