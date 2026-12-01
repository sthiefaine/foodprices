import { commodities } from '@foodprices/data';
import { apiGet, apiSuccess, query, enumParam, textParam, paginate, commodityDto, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => {
    const params = query(request, ['q', 'frequency', 'relationship', 'source', 'page', 'limit']);
    const search = textParam(params, 'q')?.toLocaleLowerCase('fr-FR');
    const frequency = enumParam(params, 'frequency', ['weekly', 'monthly', 'annual'] as const);
    const relationship = enumParam(params, 'relationship', ['upstream', 'proxy'] as const);
    const source = enumParam(params, 'source', [...new Set(commodities.map(item => item.sourceName))]);
    const result = paginate(commodities.filter(item => (!search || `${item.name} ${item.description}`.toLocaleLowerCase('fr-FR').includes(search)) && (!frequency || item.frequency === frequency) && (!relationship || item.relationship === relationship) && (!source || item.sourceName === source)), params);
    return apiSuccess(result.items.map(commodityDto), requestId, { pagination: result.pagination });
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
