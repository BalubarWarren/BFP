import { NextResponse } from 'next/server';
import { buildCsp } from './lib/csp';

// Gives every request its own CSP nonce (see lib/csp.js). The policy goes on the request so
// Next.js and app/layout.jsx can read the nonce, and on the response so the browser enforces it.
export function middleware(request) {
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  // Pages carry a one-time nonce and often signed-in data, so nothing should store them.
  response.headers.set('Cache-Control', 'no-cache, no-store, max-age=0, must-revalidate');
  return response;
}

export const config = {
  // Everything except built assets, images and fonts. Other extensions (.xml, .txt, ...) stay
  // matched: a missing one renders the app's HTML 404 page, which needs the CSP too.
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|ico|webp|woff2?)$).*)'],
};
