import { Finding } from '@/lib/types/scan';

export type SupportedFramework = 'nextjs' | 'vite' | 'express' | 'remix';

export const FRAMEWORK_LABELS: Record<SupportedFramework, string> = {
  nextjs: 'Next.js App Router',
  vite: 'Vite / React SPA',
  express: 'Express / Node.js',
  remix: 'Remix / React Router',
};

export function resolveDetectedFramework(frameworkDetected?: string): SupportedFramework | null {
  if (!frameworkDetected) return null;
  const normalized = frameworkDetected.toLowerCase();
  if (normalized.includes('next')) return 'nextjs';
  if (normalized.includes('vite')) return 'vite';
  if (normalized.includes('remix')) return 'remix';
  if (normalized.includes('express') || normalized.includes('node')) return 'express';
  return null;
}

function getServerProxyPhrase(framework: SupportedFramework | null): string {
  switch (framework) {
    case 'nextjs':
      return 'a server-only Next.js App Router Route Handler (/api/...) or Server Action reading process.env without any NEXT_PUBLIC_ prefix';
    case 'vite':
      return 'an authenticated backend API or serverless function (removing any VITE_ prefix, because Vite bundles client assets publicly)';
    case 'express':
      return 'an authenticated Express router endpoint reading server-side process.env';
    case 'remix':
      return 'a server-only Remix loader/action or resource route reading process.env';
    default:
      return 'a server-only backend API endpoint reading server environment variables (never client-bundled env prefixes)';
  }
}

function getHeaderLocationPhrase(framework: SupportedFramework | null): string {
  switch (framework) {
    case 'nextjs':
      return 'my Next.js App Router configuration (next.config.mjs headers() or middleware.ts)';
    case 'vite':
      return 'my static hosting config for this Vite app (vercel.json headers, Netlify _headers, or Nginx add_header)';
    case 'express':
      return 'my Express.js server middleware (using helmet or response header middleware)';
    case 'remix':
      return 'my Remix entry.server.tsx responseHeaders (and CDN/edge header config if applicable)';
    default:
      return 'my web server, CDN edge rules, or application middleware';
  }
}

function appendObservedContext(prompt: string, finding: Finding): string {
  const details: string[] = [];
  if (finding.assetUrl) details.push(`Observed Asset: ${finding.assetUrl}`);
  if (finding.maskedEvidence) details.push(`Redacted Evidence: ${finding.maskedEvidence}`);
  if (details.length === 0) return prompt;
  return `${prompt}\n\nContext from ShipSafe scan:\n${details.join('\n')}`;
}

function extractCookieName(finding: Finding): string {
  const match = finding.title.match(/"([^"]+)"/);
  return match ? match[1] : 'session';
}

function buildSpecificPrompt(finding: Finding, framework: SupportedFramework | null): string {
  const id = finding.id;
  const serverTarget = getServerProxyPhrase(framework);
  const headerTarget = getHeaderLocationPhrase(framework);

  // --- BaaS / Supabase ---
  if (id === 'SEC-SUPABASE-SERVICE-ROLE') {
    return `My Supabase service_role key was exposed in client-accessible code (${FRAMEWORK_LABELS[framework || 'nextjs']}).
Help me fix this per OWASP A01:2021:
1. Walk me through rotating the service_role key immediately in Supabase Dashboard (Project Settings -> API).
2. Ensure client code uses ONLY the public anon key with PostgreSQL Row-Level Security (RLS) enabled on every table.
3. Move all privileged queries requiring service_role into ${serverTarget} with explicit auth/role checks.`;
  }

  if (id === 'INFO-SUPABASE-ANON-KEY') {
    return `My frontend uses the public Supabase anon key.
Provide:
1. A PostgreSQL query to audit all tables in my public schema and confirm Row-Level Security (RLS) is enabled on every table.
2. Example RLS policies restricting SELECT/INSERT/UPDATE/DELETE to authenticated owners (auth.uid() = user_id).`;
  }

  // --- Provider-Specific Secret Rules ---
  if (id === 'SEC-OPENAI-PROJECT-KEY' || id === 'SEC-OPENAI-LEGACY-KEY') {
    return `An OpenAI secret key was detected in client-side code.
Help me remediate this per OWASP A02:2021:
1. Revoke and rotate the key immediately in the OpenAI Platform Dashboard and check usage logs for unauthorized calls.
2. Remove the OpenAI key and direct OpenAI SDK calls from client components.
3. Route completions through ${serverTarget} with rate limiting and input validation.`;
  }

  if (id === 'SEC-ANTHROPIC-KEY') {
    return `An Anthropic API key was detected in client-side code.
Help me remediate this per OWASP A02:2021:
1. Revoke and regenerate the key in the Anthropic Console immediately.
2. Remove client-side Anthropic SDK usage and proxy requests through ${serverTarget}.`;
  }

  if (id === 'SEC-STRIPE-LIVE-SECRET' || id === 'SEC-STRIPE-RESTRICTED-KEY') {
    return `A live Stripe secret/restricted key was exposed in client-side code.
Help me fix this per OWASP A02:2021:
1. Roll/revoke this key immediately in Stripe Dashboard (Developers -> API Keys).
2. Keep ONLY the Stripe publishable key (pk_live_...) in client code.
3. Move Checkout Session / PaymentIntent creation and customer lookups into ${serverTarget}.`;
  }

  if (id === 'SEC-STRIPE-WEBHOOK-SECRET') {
    return `My Stripe webhook signing secret (whsec_...) was exposed in client-side code.
Help me fix this per OWASP A02:2021:
1. Roll the webhook signing secret in Stripe Dashboard (Developers -> Webhooks).
2. Verify stripe.webhooks.constructEvent() signatures strictly inside ${serverTarget} using the raw request body.`;
  }

  if (id === 'SEC-STRIPE-PUBLISHABLE') {
    return `My frontend includes a Stripe publishable key (pk_live_...), which is expected on the client.
Verify that all payment amounts, PaymentIntents, and fulfillment state changes are calculated and confirmed strictly inside ${serverTarget} rather than trusted from client parameters.`;
  }

  if (id === 'SEC-AWS-ACCESS-KEY') {
    return `An AWS IAM Access Key ID (AKIA...) was exposed in client-side code.
Guide me through:
1. Deactivating and deleting this IAM Access Key in the AWS IAM Console.
2. Auditing AWS CloudTrail for unauthorized API calls made with this key.
3. Replacing static client credentials with short-lived IAM roles or generating S3 presigned URLs inside ${serverTarget}.`;
  }

  if (id === 'SEC-GITHUB-TOKEN') {
    return `A GitHub Personal Access Token (ghp_...) was exposed in client-side code.
Help me:
1. Revoke this token immediately in GitHub (Settings -> Developer settings -> Personal access tokens) and check repository/org audit logs.
2. Move any GitHub API integration into ${serverTarget} using a least-privilege fine-grained token or GitHub App.`;
  }

  if (id === 'SEC-SLACK-WEBHOOK') {
    return `A Slack Incoming Webhook URL was exposed in client-side code.
Help me:
1. Delete and recreate the webhook URL in Slack App settings so the leaked URL is invalidated.
2. Send Slack notifications exclusively from ${serverTarget}.`;
  }

  // --- Specific HTTP Header Findings ---
  if (id === 'HDR-MISSING-CSP') {
    return `Add an OWASP ASVS V14.4.3 compliant Content-Security-Policy header in ${headerTarget}.
Include:
- default-src 'self'
- script-src 'self' (or cryptographic nonces/hashes; avoid 'unsafe-inline' and 'unsafe-eval')
- object-src 'none'
- base-uri 'self'
- frame-ancestors 'none'`;
  }

  if (id === 'HDR-WEAK-CSP-UNSAFE-INLINE') {
    if (framework === 'vite') {
      return `My Vite app's Content-Security-Policy allows 'unsafe-inline' in script-src.
Show me how to eliminate inline scripts from index.html and tighten my static hosting CSP (vercel.json / _headers / Nginx) to script-src 'self' (or explicit SHA-256 hashes if an inline bootstrap script is unavoidable).`;
    }
    return `My Content-Security-Policy uses 'unsafe-inline' in script-src, weakening XSS protection (OWASP ASVS V14.4.3).
Show me how to generate a per-request cryptographic nonce in ${headerTarget} and pass it to scripts so 'unsafe-inline' can be removed from script-src.`;
  }

  if (id === 'HDR-WEAK-CSP-UNSAFE-EVAL') {
    return `My Content-Security-Policy allows 'unsafe-eval' in script-src (OWASP ASVS V14.4.3).
Show me how to remove 'unsafe-eval' from production CSP in ${headerTarget} (keeping it restricted to local development only if tooling requires it) and identify any dependencies calling eval() or new Function().`;
  }

  if (id === 'HDR-WEAK-CSP-WILDCARD') {
    return `My Content-Security-Policy uses a wildcard (*) in script-src (OWASP ASVS V14.4.3).
Replace * in ${headerTarget} with 'self' and explicit trusted script origins, plus object-src 'none' and base-uri 'self'.`;
  }

  if (id === 'HDR-WEAK-CSP-DATA-URI') {
    return `My Content-Security-Policy permits data: URIs in script-src (OWASP ASVS V14.4.3).
Remove data: from script-src/default-src in ${headerTarget} so encoded inline scripts cannot execute.`;
  }

  if (id === 'HDR-MISSING-HSTS' || id === 'HDR-SHORT-HSTS' || id === 'HDR-HSTS-NO-SUBDOMAINS') {
    return `Configure Strict-Transport-Security in ${headerTarget} per OWASP ASVS V14.4.5:
Set Strict-Transport-Security: max-age=63072000; includeSubDomains; preload (at minimum max-age=31536000; includeSubDomains) on all HTTPS responses.`;
  }

  if (id === 'HDR-MISSING-FRAME-OPTIONS') {
    return `Add anti-clickjacking headers in ${headerTarget} per OWASP ASVS V14.4.7:
Set X-Frame-Options: DENY and include frame-ancestors 'none' in Content-Security-Policy (or 'self' only if same-origin framing is required).`;
  }

  if (id === 'HDR-MISSING-CONTENT-TYPE-OPTIONS') {
    return `Add X-Content-Type-Options: nosniff to all routes in ${headerTarget} per OWASP ASVS V14.4.4 to prevent browser MIME-type sniffing.`;
  }

  if (id === 'HDR-MISSING-REFERRER-POLICY' || id === 'HDR-UNSAFE-REFERRER-POLICY') {
    return `Set Referrer-Policy: strict-origin-when-cross-origin (or no-referrer) in ${headerTarget} per OWASP ASVS V14.4.6 so full URLs and query parameters are not leaked to third-party origins.`;
  }

  if (id === 'HDR-LEAK-POWERED-BY') {
    if (framework === 'nextjs') {
      return `Disable the X-Powered-By header in Next.js App Router by setting poweredByHeader: false in next.config.mjs (OWASP ASVS V14.3.3).`;
    }
    if (framework === 'express') {
      return `Disable the X-Powered-By header in Express by adding app.disable('x-powered-by') or mounting helmet.hidePoweredBy() (OWASP ASVS V14.3.3).`;
    }
    return `Suppress the X-Powered-By header in ${headerTarget} per OWASP ASVS V14.3.3.`;
  }

  if (id === 'HDR-VERBOSE-SERVER-BANNER') {
    return `My HTTP response leaks a verbose Server version banner (OWASP ASVS V14.3.3).
Show me how to strip or minimize the Server header at the web server / reverse proxy layer:
- Nginx: set server_tokens off;
- Apache: set ServerTokens Prod and ServerSignature Off
- Node/CDN proxy: remove or override the Server response header at the edge.`;
  }

  // --- CORS Findings ---
  if (id.startsWith('CORS-')) {
    if (framework === 'nextjs') {
      return `Fix my CORS headers in Next.js App Router Route Handlers / middleware per OWASP ASVS V14.5.3:
Never return Access-Control-Allow-Origin: * or 'null' alongside Access-Control-Allow-Credentials: true. Validate req.headers.get('origin') against an explicit allowlist of HTTPS origins and set Vary: Origin.`;
    }
    if (framework === 'express') {
      return `Fix my Express CORS configuration per OWASP ASVS V14.5.3:
Pass an explicit origin allowlist callback to the 'cors' middleware (rejecting '*' and 'null' when credentials: true) and ensure Vary: Origin is sent.`;
    }
    return `Fix my API CORS headers per OWASP ASVS V14.5.3:
Reject wildcard (*) and 'null' origins when credentials are enabled, validate the Origin header against an explicit HTTPS allowlist, and set Vary: Origin.`;
  }

  // --- Cookie Findings ---
  if (id.startsWith('COOKIE-')) {
    const cookieName = extractCookieName(finding);
    if (framework === 'nextjs') {
      return `Harden the "${cookieName}" cookie in Next.js App Router (cookies().set(...) / NextResponse) per OWASP ASVS V3.4:
Set httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' (or 'strict' for sensitive sessions), and path: '/'.`;
    }
    if (framework === 'express') {
      return `Harden the "${cookieName}" cookie in Express (res.cookie / express-session) per OWASP ASVS V3.4:
Set httpOnly: true, secure: true (with app.set('trust proxy', 1) behind TLS proxies), and sameSite: 'lax' or 'strict'.`;
    }
    if (framework === 'remix') {
      return `Harden the "${cookieName}" cookie in Remix (createCookie / createCookieSessionStorage) per OWASP ASVS V3.4:
Set httpOnly: true, secure: process.env.NODE_ENV === 'production', and sameSite: 'lax' or 'strict'.`;
    }
    return `Harden the "${cookieName}" cookie on the server API per OWASP ASVS V3.4 by setting HttpOnly, Secure, and SameSite=Lax (or Strict).`;
  }

  // --- Build & Repository Artifacts ---
  if (id === 'ARTIFACT-EXPOSED-SOURCE-MAP') {
    if (framework === 'nextjs') {
      return `My Next.js production source maps (.js.map) are publicly accessible (OWASP A05:2021).
Ensure productionBrowserSourceMaps: false is set in next.config.mjs and verify .map files are excluded from public static hosting.`;
    }
    if (framework === 'vite') {
      return `My Vite production build is serving .js.map source maps publicly (OWASP A05:2021).
In vite.config.ts, set build: { sourcemap: false } (or 'hidden' if uploading privately to error monitoring) so .map files are never served to visitors.`;
    }
    return `My production .js.map source maps are publicly accessible (OWASP A05:2021).
Disable public source map output in my bundler configuration and block *.map static access at the web server/CDN.`;
  }

  if (id === 'ARTIFACT-EXPOSED-DOTENV' || id === 'ARTIFACT-EXPOSED-GIT-CONFIG') {
    if (framework === 'express') {
      return `A sensitive file (${finding.title}) is publicly served by Express (OWASP A05:2021).
1. Ensure express.static() serves only a dedicated public/dist directory—never the project root.
2. Add middleware or reverse-proxy rules returning 404/403 for any path starting with /.env or /.git.
3. Rotate every secret or credential that may have been exposed.`;
    }
    return `A sensitive file (${finding.title}) is publicly reachable over HTTP (OWASP A05:2021).
1. Remove .env and .git files from any public/static web root.
2. Configure web server / CDN rules (Vercel, Netlify, Nginx) to deny access to all dotfiles (^/\\.).
3. Rotate every secret or credential that may have been exposed.`;
  }

  if (id === 'ARTIFACT-EXPOSED-SWAGGER-DOCS') {
    return `My OpenAPI / Swagger specification is publicly accessible in production (OWASP A01:2021 / ASVS V14.3).
Disable Swagger/OpenAPI routes when NODE_ENV === 'production' or restrict them behind authenticated admin/VPN access.`;
  }

  return finding.fixPrompt || finding.remediationSummary;
}

/**
 * Generates an accurate, finding-specific remediation prompt tailored to the
 * detected or user-selected stack and the exact observed asset/evidence.
 */
export function getTailoredAiPrompt(finding: Finding, framework: SupportedFramework): string {
  const prompt = buildSpecificPrompt(finding, framework);
  return appendObservedContext(prompt, finding);
}

/**
 * Returns remediation guidance tailored to the scanned website's stack,
 * preserving finding-specific accuracy even when the stack is generic.
 */
export function getSiteSpecificGuidance(finding: Finding, frameworkDetected?: string): string {
  const detected = resolveDetectedFramework(frameworkDetected);
  const prompt = buildSpecificPrompt(finding, detected);
  return appendObservedContext(prompt, finding);
}
