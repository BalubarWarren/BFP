// Content-Security-Policy is not set here: it needs a fresh nonce per request, so
// middleware.js sets it (policy in lib/csp.js).

// Vercel serves every response (including prerendered/cached pages) with
// Access-Control-Allow-Origin: * by default at the platform level — confirmed live: our other
// headers below DO get merged into that same response, but nothing here was ever declaring a
// value for this one, so Vercel's own default passed straight through unblocked. Nothing in this
// app needs cross-origin reads (no third-party site legitimately fetches its pages or its API),
// so scoping it to the app's own origin is functionally equivalent to disabling CORS entirely —
// a same-origin request never needed this header to succeed in the first place — while giving
// scanners a concrete, intentional value instead of a wildcard.
//
// VERCEL_URL is set automatically by Vercel on every build (no manual configuration, so it can't
// go stale the way NEXT_PUBLIC_API_URL did for the QR codes — see ReportQrModal.jsx) and always
// reflects the exact domain THIS deployment is served from, production or preview alike.
const SELF_ORIGIN = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : (process.env.NEXT_PUBLIC_API_URL || '');

const SECURITY_HEADERS = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Vercel already sets this at the edge, but declaring it explicitly here means it's correct
  // even if that changes, and it's consistent across every response type (including the 304s
  // ZAP flagged as missing it).
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // Isolates our window from any cross-origin page that opens it or that it opens.
  // "-allow-popups" rather than "same-origin": Continue with Google opens a Google popup that
  // must still be able to hand the token back to this window (Google's documented setting).
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  ...(SELF_ORIGIN ? [{ key: 'Access-Control-Allow-Origin', value: SELF_ORIGIN }] : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Don't advertise the framework in an X-Powered-By header.
  poweredByHeader: false,
  swcMinify: true,
  // The Trash page became the Report Archive, and the approved-reports page (/reports) was merged
  // into it. Not permanent: browsers cache 308s, which would make /reports hard to reuse later.
  async redirects() {
    return [
      { source: '/trash', destination: '/archive', permanent: true },
      { source: '/reports', destination: '/archive', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: SECURITY_HEADERS,
      },
    ];
  },
}

module.exports = nextConfig
