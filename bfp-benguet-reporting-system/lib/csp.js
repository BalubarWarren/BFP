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

// sonner (components/common/ToastProvider.jsx) injects its toast CSS as a <style> element at
// runtime, with no way to give it the nonce. This is the SHA-256 of that CSS for sonner 1.7.4. If
// sonner is upgraded and toasts lose their styling (with a CSP error in the console), recompute it
// from the string sonner passes to its insert-CSS function in node_modules/sonner/dist/index.mjs.
const SONNER_CSS_HASH = "'sha256-Od9mHMH7x2G6QuoV3hsPkDCwIyqbg2DX3F5nLeCYQBc='";
// sonner first adds its <style> element EMPTY and fills in the CSS right after. Browsers check the
// empty element too and log a CSP error for it (Edge and Firefox alike), so the hash of an empty
// stylesheet is allowed as well. An empty stylesheet applies no styles, so this opens nothing.
const EMPTY_STYLE_HASH = "'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='";

const withSupabase =(directive) => directive + (SUPABASE_ORIGIN ? ` ${SUPABASE_ORIGIN}` : '');

export function buildCsp(nonce) {
  return [
    "default-src 'self'",
    // 'unsafe-eval' in development only: `next dev` evaluates its hot-reload bundles as strings.
    `script-src 'self' 'nonce-${nonce}' ${PDFJS_CDN_ORIGIN} ${GOOGLE_IDENTITY_ORIGIN}` +
      (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
    // <style> elements need the nonce, or must be sonner's toast CSS (see SONNER_CSS_HASH and EMPTY_STYLE_HASH).
    `style-src 'self' 'nonce-${nonce}' ${SONNER_CSS_HASH} ${EMPTY_STYLE_HASH} ${GOOGLE_IDENTITY_ORIGIN}/gsi/style`,
    // style="" attributes stay allowed: React style={...}, recharts, pdf.js and Google's button
    // all set them, and they cannot run code.
    "style-src-attr 'unsafe-inline'",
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
