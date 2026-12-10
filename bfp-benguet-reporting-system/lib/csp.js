// Content-Security-Policy, built per request by middleware.js with a fresh nonce.
//
// script-src uses a nonce instead of 'unsafe-inline': middleware.js puts this policy on the
// request too, and Next.js reads the nonce from it and stamps it onto its own inline
// hydration/RSC scripts. app/layout.jsx stamps it onto the theme and service-worker scripts.
// An injected <script> without the nonce is blocked.
//
// No 'strict-dynamic': GoogleSignInButton.jsx and pdf.js's fallback load scripts from the
// allowlisted hosts below, which a host allowlist handles without it.

// Attachment storage host, the same env var lib/storage.js uses. Empty if missing, so the
// directives just allow 'self' rather than breaking.
const SUPABASE_ORIGIN = (() => {
  try {
    return new URL(process.env.SUPABASE_URL).origin;
  } catch {
    return '';
  }
})();

// PdfAnnotator.jsx loads the pdf.js worker from unpkg at runtime. pdf.js builds the worker from a
// blob: URL, and falls back to a plain <script> if that is blocked, so script-src needs unpkg and
// worker-src needs unpkg and blob:.
const PDFJS_CDN_ORIGIN = 'https://unpkg.com';

// "Sign in with Google" (GoogleSignInButton.jsx): script, button iframe and button stylesheet.
const GOOGLE_IDENTITY_ORIGIN = 'https://accounts.google.com';

const withSupabase = (directive) => directive + (SUPABASE_ORIGIN ? ` ${SUPABASE_ORIGIN}` : '');

export function buildCsp(nonce) {
  return [
    "default-src 'self'",
    // 'unsafe-eval' in development only: `next dev` evaluates its hot-reload bundles as strings.
    `script-src 'self' 'nonce-${nonce}' ${PDFJS_CDN_ORIGIN} ${GOOGLE_IDENTITY_ORIGIN}` +
      (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
    // 'unsafe-inline' kept for styles on purpose: React style={...} attributes and Google's button
    // set inline styles, and inline CSS cannot run code.
    `style-src 'self' 'unsafe-inline' ${GOOGLE_IDENTITY_ORIGIN}/gsi/style`,
    // *.googleusercontent.com: profile photos from users' Google accounts (lib/google-auth.js).
    withSupabase("img-src 'self' data: https://*.googleusercontent.com"),
    "font-src 'self'",
    withSupabase(`connect-src 'self' ${PDFJS_CDN_ORIGIN} ${GOOGLE_IDENTITY_ORIGIN}`),
    withSupabase(`frame-src 'self' ${GOOGLE_IDENTITY_ORIGIN}`),
    `worker-src 'self' blob: ${PDFJS_CDN_ORIGIN}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Belt-and-suspenders with X-Frame-Options in next.config.js.
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}
