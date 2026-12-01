import { getDataMode } from '@/lib/runtime';
export const dynamic = 'force-dynamic';
export function GET() {
  return Response.json({ status: 'ok', service: 'foodprices-web', mode: getDataMode() }, { headers: { 'Cache-Control': 'no-store' } });
}
