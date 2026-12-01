import { getDataMode } from '../../../lib/runtime';
export const dynamic = 'force-dynamic';
export function GET() {
  const mode = getDataMode();
  // The public website uses independent, failure-tolerant OFF/Open Prices readers.
  // Readiness does not certify external availability, a merchant DB or any collection.
  const ready = mode !== 'unsupported';
  return Response.json({ status: ready ? 'ready' : 'not-ready', mode, isDemo: mode === 'demo', publicSources: ['Open Food Facts', 'Open Prices'], collectionEnabled: false, qualifiedStores: 0, ...(ready ? {} : { code: 'INVALID_DATA_MODE' }) }, { status: ready ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}
