import { collectionRuns } from '@foodprices/data';
import { ApiError, apiGet, apiSuccess, query, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return apiGet(async requestId => {
    query(request, []); const { id } = await context.params;
    const run = collectionRuns.find(item => item.id === id);
    if (!run) throw new ApiError(404, 'RUN_CONFIGURATION_NOT_FOUND', 'Cette configuration candidate n’existe pas.');
    return apiSuccess({ ...run, scheduledAt: null, plannedFixtureDate: run.scheduledAt, isScheduled: false, isDemo: true }, requestId, {}, true);
  });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
