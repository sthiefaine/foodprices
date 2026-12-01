import { formatChanges } from '@foodprices/data';
import { apiGet, apiSuccess, query, readonlyMutation } from '@/lib/api';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return apiGet(requestId => { query(request, []); return apiSuccess({ validatedFindings: [], educationalExamples: formatChanges, publishedRealAlerts: 0 }, requestId); });
}
export { readonlyMutation as POST, readonlyMutation as PUT, readonlyMutation as PATCH, readonlyMutation as DELETE };
