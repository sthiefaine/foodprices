import { collectionRuns } from '@foodprices/data';
import { apiGet, apiSuccess, query, textParam, requireStore, paginate, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => {
    const params = query(request, ['store', 'page', 'limit']); const store = textParam(params, 'store', 128);
    if (store) requireStore(store);
    const result = paginate(collectionRuns.filter(run => !store || run.storeId === store), params);
    return apiSuccess(result.items.map(run => ({ ...run, scheduledAt: null, plannedFixtureDate: run.scheduledAt, isScheduled: false, isDemo: true })), requestId, { pagination: result.pagination, note: 'Configuration candidate uniquement : aucune tâche réelle n’est planifiée ou lancée.' });
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
