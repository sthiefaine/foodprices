import { getCommodity } from '@foodprices/data';
import { apiGet, apiSuccess, query, requireProduct, commodityDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return apiGet(async requestId => {
    query(request, []); const product = requireProduct((await context.params).id);
    const links = product.commodityIds.flatMap(id => {
      const series = getCommodity(id);
      return series ? [{ series: commodityDto(series), relationship: series.relationship, status: 'unverified-demonstration', validated: false, declaredPercentage: null, justification: 'Correspondance éditoriale illustrative à examiner ; ni coût industriel ni marge calculés.', isDemo: true }] : [];
    });
    return apiSuccess({ productId: product.id, links, validatedRealLinks: 0 }, requestId);
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
