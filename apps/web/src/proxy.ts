import { NextResponse, type NextRequest } from 'next/server';
import { getDataMode } from './lib/runtime';

/** Legacy fixture pages remain available only in explicitly selected demo mode. */
export function proxy(request: NextRequest) {
  if (getDataMode() === 'demo') return NextResponse.next();
  const destination = new URL('/explorer', request.url);
  const city = request.nextUrl.searchParams.get('ville');
  if (city && ['montpellier', 'paris', 'lyon', 'bordeaux', 'lille'].includes(city)) destination.searchParams.set('ville', city);
  // Other legacy filters refer to candidate identities, not real source products.
  const response = NextResponse.redirect(destination, 307);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/produits/:path*', '/comparer/:path*', '/matieres-premieres/:path*', '/admin/:path*'] };
