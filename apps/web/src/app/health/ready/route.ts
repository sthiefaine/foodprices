import { getDataMode, isRealDataReady } from '@/lib/runtime';
export const dynamic = 'force-dynamic';
export function GET() {
  const mode = getDataMode();
  const ready = mode === 'demo' || (mode === 'live' && isRealDataReady());
  return Response.json({ status: ready ? 'ready' : 'not-ready', mode, isDemo: mode === 'demo', qualifiedStores: 0, liveSources: 0, ...(ready ? {} : { code: mode === 'live' ? 'LIVE_DATA_NOT_READY' : 'INVALID_DATA_MODE' }) }, { status: ready ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}
