import { Finding } from '@/lib/types/scan';

export type SupportedFramework = 'nextjs' | 'vite' | 'express' | 'remix';

export const FRAMEWORK_LABELS: Record<SupportedFramework, string> = {
  nextjs: 'Next.js App Router',
  vite: 'Vite / React SPA',
  express: 'Express / Node.js',
  remix: 'Remix / React Router',
};

/**
 * Maps a detected framework string from the scanner to a supported remediation target.
 * Returns null when the site uses an unrecognized/generic stack so we don't force
 * irrelevant framework-specific advice.
 */
export function resolveDetectedFramework(frameworkDetected?: string): SupportedFramework | null {
  if (!frameworkDetected) return null;
  const normalized = frameworkDetected.toLowerCase();
  if (normalized.includes('next')) return 'nextjs';
  if (normalized.includes('vite')) return 'vite';
  if (normalized.includes('remix')) return 'remix';
  if (normalized.includes('express') || normalized.includes('node')) return 'express';
  return null;
}

/**
 * Dynamically customizes remediation prompts based on the detected stack
 * while strictly adhering to OWASP Top 10 (2021) and OWASP ASVS v4.0 guidance.
 */
export function getTailoredAiPrompt(finding: Finding, framework: SupportedFramework): string {
  const { category, id } = finding;

  // 1. Supabase service_role Key Leaks (OWASP A01:2021)
  if (id === 'SEC-SUPABASE-SERVICE-ROLE') {
    switch (framework) {
      case 'nextjs':
        return `I accidentally leaked my Supabase service_role key in client code.
Please help me fix this in Next.js App Router:
1. Remind me how to rotate the service_role key in the Supabase Dashboard (Settings -> API).
2. Ensure my client code uses ONLY NEXT_PUBLIC_SUPABASE_ANON_KEY with Row-Level Security (RLS) enabled.
3. Move all privileged operations into a Next.js Server Action or API Route Handler (/api/admin/route.ts) with authentication/authorization checks where process.env.SUPABASE_SERVICE_ROLE_KEY is read strictly on the server without the NEXT_PUBLIC_ prefix.`;

      case 'vite':
        return `I accidentally exposed my Supabase service_role key in my Vite/React SPA.
Please help me fix this:
1. Show me how to rotate the service_role key immediately in Supabase Dashboard.
2. In my Vite .env, ensure the client ONLY uses VITE_SUPABASE_ANON_KEY with Row-Level Security (RLS) enabled.
3. Because Vite builds a client-side SPA, show me how to move service_role tasks into a backend API (e.g. Supabase Edge Function or Express service) that verifies user auth before executing privileged queries.`;

      case 'express':
        return `My Supabase service_role key was found in frontend code.
Help me move this logic to my Express backend:
1. Rotate the key in Supabase Dashboard.
2. Store SUPABASE_SERVICE_ROLE_KEY in server-only environment configuration.
3. Create an authenticated, role-checked Express endpoint to execute privileged queries on the server.`;

      case 'remix':
        return `My Supabase service_role key was exposed in client code.
Help me fix this in Remix:
1. Rotate the key in Supabase Dashboard.
2. Ensure only the public anon key is exposed to the client with Row-Level Security (RLS) enabled.
3. Move all service_role database queries inside server-only Remix loader/action functions after verifying the user's session.`;
    }
  }

  // 2. General Client-Bundled Secret Leaks (OWASP A02:2021)
  if (category === 'secrets' && finding.severity !== 'info') {
    switch (framework) {
      case 'nextjs':
        return `A sensitive credential (${finding.title}) was exposed in my Next.js client bundle.
Help me remediate this per OWASP guidelines:
1. Revoke and rotate the exposed credential immediately and audit provider access logs.
2. Remove any NEXT_PUBLIC_ prefix or hardcoded literal from client components.
3. Proxy the provider call through an authenticated Next.js App Router Route Handler (/api/...) reading process.env strictly on the server.`;

      case 'vite':
        return `A sensitive credential (${finding.title}) was exposed in my Vite client bundle.
Help me remediate this per OWASP guidelines:
1. Revoke and rotate the exposed credential immediately.
2. Remove any VITE_ prefix or hardcoded credential from frontend source files.
3. Route requests requiring this secret through an authenticated backend API or serverless proxy rather than calling the third-party API directly from the browser.`;

      case 'express':
        return `A sensitive credential (${finding.title}) was exposed in client-side code served by Express.
Help me remediate this:
1. Revoke and rotate the credential immediately.
2. Store it in server-only environment variables and expose only an authenticated Express API route for client interactions.`;

      case 'remix':
        return `A sensitive credential (${finding.title}) was exposed in my Remix client bundle.
Help me remediate this:
1. Revoke and rotate the credential immediately.
2. Move all SDK calls using this secret into server-only Remix loader/action handlers or resource routes.`;
    }
  }

  // 3. HTTP Security Headers (OWASP A05:2021 / ASVS V14.4)
  if (category === 'headers') {
    switch (framework) {
      case 'nextjs':
        return `Configure OWASP ASVS v4.0 security headers in my Next.js configuration (next.config.mjs / middleware.ts):
- Content-Security-Policy (CSP): default-src 'self'; nonce-based script-src (avoid 'unsafe-inline' and 'unsafe-eval'); object-src 'none'; base-uri 'self'; frame-ancestors 'none'.
- Strict-Transport-Security: max-age=63072000; includeSubDomains; preload.
- X-Frame-Options: DENY.
- X-Content-Type-Options: nosniff.
- Referrer-Policy: strict-origin-when-cross-origin.
- Permissions-Policy: camera=(), microphone=(), geolocation=().
- Ensure poweredByHeader: false is set in next.config.mjs.`;

      case 'vite':
        return `My Vite app is missing OWASP-recommended HTTP security headers.
Since Vite outputs static files, provide production header configs for:
1. Vercel (vercel.json) or Netlify (_headers), or Nginx add_header directives.
Include:
- Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none' (avoid 'unsafe-inline' / 'unsafe-eval').
- Strict-Transport-Security: max-age=63072000; includeSubDomains; preload.
- X-Frame-Options: DENY, X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin.`;

      case 'express':
        return `Configure OWASP-compliant HTTP security headers in my Express.js server using 'helmet':
1. Set app.disable('x-powered-by') and mount helmet().
2. Configure helmet.contentSecurityPolicy() with defaultSrc: ["'self'"], scriptSrc: ["'self'"] (no 'unsafe-inline' or 'unsafe-eval'), objectSrc: ["'none'"], baseUri: ["'self'"], frameAncestors: ["'none'"].
3. Configure helmet.hsts({ maxAge: 63072000, includeSubDomains: true, preload: true }), frameguard: { action: 'deny' }, and referrerPolicy: { policy: 'strict-origin-when-cross-origin' }.`;

      case 'remix':
        return `Configure OWASP-compliant HTTP security headers in my Remix application (entry.server.tsx):
Append Content-Security-Policy (default-src 'self'; script-src with nonces instead of 'unsafe-inline'/'unsafe-eval'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'), Strict-Transport-Security: max-age=63072000; includeSubDomains; preload, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, and Referrer-Policy: strict-origin-when-cross-origin to responseHeaders.`;
    }
  }

  // 4. CORS Misconfiguration (OWASP A01:2021 / ASVS V14.5.3)
  if (category === 'cors') {
    switch (framework) {
      case 'nextjs':
        return `Fix my CORS configuration in Next.js Route Handlers / middleware per OWASP ASVS V14.5.3:
Never return Access-Control-Allow-Origin: * or 'null' together with Access-Control-Allow-Credentials: true.
Validate req.headers.get('origin') against an explicit allowlist of trusted HTTPS origins and set Vary: Origin.`;

      case 'express':
        return `Fix my Express CORS configuration per OWASP ASVS V14.5.3:
Configure the 'cors' middleware with an explicit origin allowlist function (rejecting '*' and 'null' when credentials: true) and set Vary: Origin.`;

      case 'vite':
      case 'remix':
        return `Fix the API CORS configuration per OWASP ASVS V14.5.3:
Reject wildcard (*) and 'null' origins when credentials are enabled; validate the request Origin header against an explicit allowlist of trusted HTTPS origins.`;
    }
  }

  // 5. Cookie Hygiene (OWASP ASVS V3.4)
  if (category === 'cookies') {
    switch (framework) {
      case 'nextjs':
        return `Harden cookie settings in my Next.js Route Handlers / Server Actions per OWASP ASVS V3.4:
Set httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' (or 'strict' for sensitive cookies), and path: '/' on all session and auth cookies.`;

      case 'express':
        return `Harden cookie settings in my Express session/cookie middleware per OWASP ASVS V3.4:
Set httpOnly: true, secure: true (behind trust proxy in production), and sameSite: 'lax' or 'strict'.`;

      case 'remix':
        return `Harden createCookie / createCookieSessionStorage in Remix per OWASP ASVS V3.4:
Set httpOnly: true, secure: process.env.NODE_ENV === 'production', and sameSite: 'lax' (or 'strict').`;

      case 'vite':
        return `Harden session cookies set by my backend API per OWASP ASVS V3.4:
Ensure all auth/session cookies include HttpOnly, Secure, and SameSite=Lax (or Strict).`;
    }
  }

  // 6. Exposed Production Source Maps (OWASP A05:2021)
  if (id === 'ARTIFACT-EXPOSED-SOURCE-MAP') {
    switch (framework) {
      case 'nextjs':
        return `My production .js.map source maps are publicly downloadable.
In Next.js, ensure productionBrowserSourceMaps: false is set in next.config.mjs and verify that my build output excludes .map files from public hosting.`;

      case 'vite':
        return `My production build is exposing .js.map files.
In vite.config.ts, configure build: { sourcemap: false } (or 'hidden' if uploading privately to error tracking) so .map files are not served publicly.`;

      case 'express':
      case 'remix':
        return `My web app is serving source maps (.js.map) to public visitors.
Disable public source map output in my production bundler configuration and block *.map static serving.`;
    }
  }

  // 7. Exposed .env / .git / Swagger Artifacts (OWASP A05:2021 / A01:2021)
  if (id === 'ARTIFACT-EXPOSED-DOTENV' || id === 'ARTIFACT-EXPOSED-GIT-CONFIG') {
    switch (framework) {
      case 'nextjs':
      case 'vite':
      case 'remix':
        return `A sensitive repository/environment artifact (${finding.title}) is publicly accessible over HTTP.
Help me fix this immediately:
1. Remove .env and .git directories from any public/static web root.
2. Add web server / CDN rules (Vercel, Netlify, or Nginx) to deny all HTTP access to dotfiles (^/\\.).
3. Rotate every secret or credential that may have been exposed.`;

      case 'express':
        return `A sensitive artifact (${finding.title}) is being served by Express.
Ensure express.static() only serves a dedicated build/public directory (never the project root), add middleware blocking requests to /\\.env and /\\.git, and rotate any exposed secrets.`;
    }
  }

  if (id === 'ARTIFACT-EXPOSED-SWAGGER-DOCS') {
    return `My OpenAPI / Swagger specification is publicly accessible in production (${finding.assetUrl || '/swagger.json'}).
Per OWASP A01:2021 & ASVS V14.3, disable Swagger/OpenAPI endpoints in production builds or restrict them behind authenticated internal access.`;
  }

  return finding.fixPrompt;
}

/**
 * Returns remediation guidance tailored to the scanned website's detected stack.
 * Falls back to the finding's default remediation guidance when the stack is generic.
 */
export function getSiteSpecificGuidance(finding: Finding, frameworkDetected?: string): string {
  const detected = resolveDetectedFramework(frameworkDetected);
  if (!detected) {
    return finding.fixPrompt || finding.remediationSummary;
  }
  return getTailoredAiPrompt(finding, detected);
}
