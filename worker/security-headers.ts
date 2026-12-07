/**
 * Security headers for the HTML the worker serves. Cloudflare applies `public/_headers` only to
 * assets it serves directly, not to responses from the worker, so the worker sets them itself.
 * They must match the `/*` block of `public/_headers`; a test checks that they do.
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' https://sprites.pokemon-team-builder.com data:; font-src 'self'; connect-src 'self' https://api.pokemon-team-builder.com https://cloudflareinsights.com; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), payment=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};
