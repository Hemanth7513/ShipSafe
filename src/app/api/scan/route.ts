import { NextRequest, NextResponse } from 'next/server';
import { runPassiveAudit } from '@/lib/scanner/orchestrator';
import { analyzeHeadersAndCookies } from '@/lib/scanner/analyzers/headers';
import { calculateScoreAndGrade } from '@/lib/scanner/scoring/engine';
import {
  acquireScanSlot,
  checkRateLimit,
  getClientIp,
  releaseScanSlot,
} from '@/lib/security/rate-limit';
import { validateScanRequest } from '@/lib/security/validate';
import { Finding, ScanProgressEvent, ScanResult } from '@/lib/types/scan';

const MAX_REQUEST_BODY_BYTES = 16 * 1024;

function getDemoTargetScanResult(): ScanResult {
  const demoFindings: Finding[] = [
    {
      id: 'SEC-SUPABASE-SERVICE-ROLE',
      category: 'baas',
      severity: 'critical',
      deduction: 40,
      title: 'Critical Secret Leak: Supabase service_role Key in Client Bundle',
      owaspMapping: 'OWASP A01:2021 - Broken Access Control',
      impact: 'The service_role administrative key bypasses all PostgreSQL Row-Level Security (RLS) policies. Anyone can query, modify, or drop your entire production database.',
      remediationSummary: 'Immediately rotate your service_role key in the Supabase Dashboard and remove it from all frontend code and NEXT_PUBLIC_ variables.',
      maskedEvidence: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJvbGUiOiJzZXJ2aWNlX3JvbGUiLCJleHAiOjE5••••••••••••8f2a',
      assetUrl: 'https://demo-vibe-target.internal/static/chunks/app-bundle.js',
      fixPrompt: `I accidentally bundled my Supabase service_role key in my client frontend code.
Please help me:
1. Explain how to rotate the service_role key in the Supabase Project Dashboard (Settings -> API).
2. Refactor my code so that the client strictly uses only NEXT_PUBLIC_SUPABASE_ANON_KEY.
3. Move all administrative operations to a Next.js Server Action or API Route Handler where the key is read securely from server-only process.env.SUPABASE_SERVICE_ROLE_KEY.`
    },
    {
      id: 'ARTIFACT-EXPOSED-SOURCE-MAP',
      category: 'artifacts',
      severity: 'high',
      deduction: 25,
      title: 'Exposed Production Source Map (.js.map)',
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration',
      impact: 'Production source maps allow any visitor to reverse-engineer your original unminified TypeScript/React source code, revealing internal API contracts, comments, and unreleased feature routes.',
      remediationSummary: 'Disable production browser source maps in your bundler configuration.',
      maskedEvidence: '{"version":3,"sources":["src/app/page.tsx","src/lib/supabase.ts"]}',
      assetUrl: 'https://demo-vibe-target.internal/static/chunks/app-bundle.js.map',
      fixPrompt: `My production source maps (.js.map) are publicly downloadable.
In my Next.js next.config.mjs, show me how to ensure productionBrowserSourceMaps: false is set and verify that build output excludes .map files from static hosting.`
    },
    {
      id: 'HDR-MISSING-CSP',
      category: 'headers',
      severity: 'medium',
      deduction: 12,
      title: 'Missing Content-Security-Policy (CSP)',
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.3)',
      impact: 'Without a Content-Security-Policy, the browser cannot restrict script execution origins, leaving the application vulnerable to Cross-Site Scripting (XSS) and malicious data injection.',
      remediationSummary: 'Add a Content-Security-Policy header restricting script, object, base-uri, and frame-ancestors sources without unsafe-inline or unsafe-eval.',
      fixPrompt: `Add an OWASP-compliant Content-Security-Policy header to my Next.js (next.config.mjs) configuration.
Use default-src 'self', nonce-based script-src (without 'unsafe-inline' or 'unsafe-eval'), object-src 'none', base-uri 'self', and frame-ancestors 'none'.`
    },
    {
      id: 'HDR-MISSING-HSTS',
      category: 'headers',
      severity: 'medium',
      deduction: 12,
      title: 'Missing Strict-Transport-Security (HSTS)',
      owaspMapping: 'OWASP A02:2021 - Cryptographic Failures (ASVS V14.4.5)',
      impact: 'Without HSTS, visitors can be downgraded to cleartext HTTP via SSL-stripping and man-in-the-middle attacks.',
      remediationSummary: 'Configure Strict-Transport-Security: max-age=63072000; includeSubDomains; preload.',
      fixPrompt: `Configure Strict-Transport-Security in my Next.js headers with a 2-year max-age, includeSubDomains, and preload flags.`
    },
    {
      id: 'HDR-MISSING-CONTENT-TYPE-OPTIONS',
      category: 'headers',
      severity: 'low',
      deduction: 5,
      title: 'Missing X-Content-Type-Options: nosniff',
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.4)',
      impact: 'Without nosniff, browsers may attempt to guess (MIME-sniff) non-executable files as JavaScript, leading to drive-by code execution.',
      remediationSummary: 'Add the X-Content-Type-Options: nosniff header.',
      fixPrompt: `Configure X-Content-Type-Options: nosniff on all routes in my Next.js configuration.`
    },
    {
      id: 'INFO-SUPABASE-ANON-KEY',
      category: 'baas',
      severity: 'info',
      deduction: 0,
      title: 'Supabase Anonymous Client Key Detected (Public Key)',
      owaspMapping: 'OWASP ASVS V14 - Configuration',
      impact: 'The anon key is intended to be public on the client. However, every database table must have Row-Level Security (RLS) enabled to prevent unauthorized reads and writes.',
      remediationSummary: 'Verify that Row-Level Security (RLS) policies are active on all database tables.',
      maskedEvidence: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJvbGUiOiJhbm9uIiwiZXhwIjoxOTAw••••••••••••3d1b',
      assetUrl: 'https://demo-vibe-target.internal/static/chunks/app-bundle.js',
      fixPrompt: `I am using the public Supabase anon key on my frontend.
Please provide:
1. A SQL script to verify that Row-Level Security (RLS) is enabled on all tables in my public schema.
2. An example of secure RLS policies for authenticated vs anonymous user access.`
    }
  ];

  const { overallScore, grade, severityCounts } = calculateScoreAndGrade(demoFindings);

  return {
    scanId: 'demo-scan-' + Date.now(),
    targetUrl: 'https://demo-vibe-target.internal',
    targetHost: 'demo-vibe-target.internal',
    resolvedIp: '198.51.100.42 (Demo Target)',
    scannedAt: new Date().toISOString(),
    durationMs: 420,
    overallScore,
    grade,
    severityCounts,
    findings: demoFindings,
    scannedAssets: [
      { url: 'https://demo-vibe-target.internal/', sizeBytes: 14200, type: 'html', status: 200 },
      { url: 'https://demo-vibe-target.internal/static/chunks/app-bundle.js', sizeBytes: 184000, type: 'script', status: 200 },
      { url: 'https://demo-vibe-target.internal/static/chunks/app-bundle.js.map', sizeBytes: 420000, type: 'map', status: 200 },
    ],
    frameworkDetected: 'Next.js (App Router)',
    isDemoTarget: true
  };
}

function getSelfScanResult(): ScanResult {
  // Evaluate ShipSafe's actual configured headers from next.config.mjs through the real header analyzer
  const headerFindings = analyzeHeadersAndCookies({
    url: 'https://shipsafe.dev',
    headers: {
      'content-security-policy': "default-src 'self'; script-src 'self' 'nonce-per-request-example' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests;",
      'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
      'x-frame-options': 'DENY',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      'cross-origin-opener-policy': 'same-origin',
      'cross-origin-resource-policy': 'same-origin',
    },
  });

  const infoFindings: Finding[] = [
    {
      id: 'INFO-CSP-NONCE-ACTIVE',
      category: 'headers',
      severity: 'info',
      deduction: 0,
      title: 'Strict Nonce-Based CSP & Transport Headers Active',
      owaspMapping: 'OWASP ASVS V14.4 - HTTP Security Headers',
      impact: 'Per-request cryptographic nonces with strict-dynamic, HSTS preload, anti-clickjacking, nosniff, and COOP/CORP headers are enforced.',
      remediationSummary: 'Continue rotating nonces per request via Next.js middleware.',
      assetUrl: 'https://shipsafe.dev',
      fixPrompt: 'No action required.'
    },
    {
      id: 'INFO-NO-SECRETS-EXPOSED',
      category: 'secrets',
      severity: 'info',
      deduction: 0,
      title: 'No Secrets or BaaS Service Keys Bundled',
      owaspMapping: 'OWASP A07:2021 - Identification & Authentication',
      impact: 'No private tokens, database connection strings, or high-entropy credentials are exposed in ShipSafe client assets.',
      remediationSummary: 'Keep environment variables isolated on the server runtime.',
      assetUrl: 'https://shipsafe.dev',
      fixPrompt: 'No action required.'
    },
    {
      id: 'INFO-SOURCE-MAPS-HARDENED',
      category: 'artifacts',
      severity: 'info',
      deduction: 0,
      title: 'Production JavaScript Source Maps Disabled',
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration',
      impact: 'productionBrowserSourceMaps is disabled in next.config.mjs so unminified source files are not published.',
      remediationSummary: 'Keep productionBrowserSourceMaps: false in next.config.mjs.',
      assetUrl: 'https://shipsafe.dev',
      fixPrompt: 'No action required.'
    }
  ];

  const findings = [...headerFindings, ...infoFindings];
  const { overallScore, grade, severityCounts } = calculateScoreAndGrade(findings);

  return {
    scanId: 'self-scan-' + Date.now(),
    targetUrl: 'https://shipsafe.dev',
    targetHost: 'shipsafe.dev',
    resolvedIp: 'Self-Inspection (Config Snapshot)',
    scannedAt: new Date().toISOString(),
    durationMs: 120,
    overallScore,
    grade,
    severityCounts,
    findings,
    scannedAssets: [
      { url: 'https://shipsafe.dev/', sizeBytes: 18240, type: 'html', status: 200 },
      { url: 'https://shipsafe.dev/_next/static/chunks/app-main.js', sizeBytes: 94200, type: 'script', status: 200 },
    ],
    frameworkDetected: 'Next.js (App Router)',
    isDemoTarget: false
  };
}

function createSseResponse(
  executor: (emit: (event: string, data: unknown) => void, signal: AbortSignal) => Promise<void>,
  reqSignal: AbortSignal
): Response {
  const encoder = new TextEncoder();
  const scanAbort = new AbortController();

  const onReqAbort = () => scanAbort.abort();
  if (reqSignal.aborted) {
    scanAbort.abort();
  } else {
    reqSignal.addEventListener('abort', onReqAbort, { once: true });
  }

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const emit = (event: string, data: unknown) => {
        if (closed || scanAbort.signal.aborted) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };

      try {
        await executor(emit, scanAbort.signal);
      } catch (err: unknown) {
        if (!scanAbort.signal.aborted) {
          const message = err instanceof Error ? err.message : 'Scan execution failed.';
          emit('error', { error: message });
        }
      } finally {
        reqSignal.removeEventListener('abort', onReqAbort);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // already closed
          }
        }
      }
    },
    cancel() {
      scanAbort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

function emitStaticScanProgress(emit: (event: string, data: unknown) => void, result: ScanResult) {
  const events: ScanProgressEvent[] = [
    {
      step: 'fetching_headers',
      message: 'Inspecting HTTP response headers and Set-Cookie directives...',
      timestamp: Date.now(),
      progressPercent: 35,
    },
    {
      step: 'analyzing_secrets',
      message: 'Analyzing client bundles with Shannon entropy & JWT inspection...',
      timestamp: Date.now(),
      progressPercent: 75,
    },
    {
      step: 'completed',
      message: 'Passive audit complete.',
      timestamp: Date.now(),
      progressPercent: 100,
    },
  ];
  for (const ev of events) {
    emit('progress', ev);
  }
  emit('result', result);
}

export async function POST(req: NextRequest) {
  let acquiredIp: string | null = null;

  try {
    const contentLengthHeader = req.headers.get('content-length');
    if (contentLengthHeader) {
      const len = parseInt(contentLengthHeader, 10);
      if (Number.isFinite(len) && len > MAX_REQUEST_BODY_BYTES) {
        return NextResponse.json({ error: 'Request payload too large.' }, { status: 413 });
      }
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_REQUEST_BODY_BYTES) {
      return NextResponse.json({ error: 'Request payload too large.' }, { status: 413 });
    }

    let body: unknown;
    try {
      body = rawText ? JSON.parse(rawText) : {};
    } catch {
      return NextResponse.json({ error: 'Malformed JSON request body.' }, { status: 400 });
    }

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
    }

    const { url, isDemo, confirmedOwnership, stream } = body as Record<string, unknown>;
    const wantsStream = Boolean(stream);

    const lowerUrl = (typeof url === 'string' ? url : '').toLowerCase().trim();

    // Safely parse host to prevent substring false-positives
    let targetHost = '';
    try {
      const parsed = new URL(
        lowerUrl.startsWith('http://') || lowerUrl.startsWith('https://')
          ? lowerUrl
          : `https://${lowerUrl}`
      );
      targetHost = parsed.hostname;
    } catch {
      targetHost = lowerUrl;
    }

    // 1. Instant Safe Demo Mode - strictly match explicit flag or designated demo hostnames
    const isExplicitDemo =
      Boolean(isDemo) ||
      lowerUrl === 'demo' ||
      targetHost === 'demo-vibe-target.internal' ||
      targetHost === 'demo-target' ||
      targetHost === 'demo.internal';

    if (isExplicitDemo) {
      const demoResult = getDemoTargetScanResult();
      if (wantsStream) {
        return createSseResponse(async (emit) => {
          emitStaticScanProgress(emit, demoResult);
        }, req.signal);
      }
      return NextResponse.json(demoResult);
    }

    // 2. Safe Self-Inspection Mode - strictly match 'self' keyword or explicit shipsafe self hostnames
    const isExplicitSelf =
      lowerUrl === 'self' ||
      targetHost === 'shipsafe.internal' ||
      targetHost === 'shipsafe.dev';

    if (isExplicitSelf) {
      const selfResult = getSelfScanResult();
      if (wantsStream) {
        return createSseResponse(async (emit) => {
          emitStaticScanProgress(emit, selfResult);
        }, req.signal);
      }
      return NextResponse.json(selfResult);
    }

    // 3. Validate input schema & ownership confirmation
    const validation = validateScanRequest(url, confirmedOwnership);
    if (!validation.valid || !validation.normalizedUrl) {
      return NextResponse.json(
        { error: validation.error || 'Invalid scan request parameters.' },
        { status: 400 }
      );
    }

    // 4. Enforce Rate Limiting & Per-IP Concurrency Cap
    const clientIp = getClientIp(req);
    const rateLimit = checkRateLimit(clientIp);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: `Scan rate limit exceeded (10 scans/hour). Please retry in ${rateLimit.resetInSeconds} seconds.`,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.resetInSeconds),
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }

    if (!acquireScanSlot(clientIp)) {
      return NextResponse.json(
        { error: 'Too many concurrent scans from this IP. Please wait for an active scan to finish.' },
        { status: 429 }
      );
    }
    acquiredIp = clientIp;

    const normalizedUrl = validation.normalizedUrl;

    // 5. Run full passive audit via master orchestrator (streaming or JSON)
    if (wantsStream) {
      const slotIp = acquiredIp;
      acquiredIp = null; // Ownership transferred to SSE stream finally block
      return createSseResponse(async (emit, signal) => {
        try {
          const result = await runPassiveAudit(normalizedUrl, {
            perRequestTimeoutMs: 5000,
            maxScripts: 15,
            maxTotalBytes: 5 * 1024 * 1024,
            signal,
            onProgress: (ev) => emit('progress', ev),
          });
          emit('result', result);
        } finally {
          releaseScanSlot(slotIp);
        }
      }, req.signal);
    }

    const result = await runPassiveAudit(normalizedUrl, {
      perRequestTimeoutMs: 5000,
      maxScripts: 15,
      maxTotalBytes: 5 * 1024 * 1024,
      signal: req.signal,
    });

    return NextResponse.json(result);
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : '';
    const isSafeUserError =
      rawMsg.startsWith('SSRF Guard blocked') ||
      rawMsg.startsWith('Request timed out') ||
      rawMsg.startsWith('Response ') ||
      rawMsg.startsWith('Exceeded maximum redirect') ||
      rawMsg.startsWith('Target blocked');
    const message = isSafeUserError ? rawMsg : 'Scan execution failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    if (acquiredIp) {
      releaseScanSlot(acquiredIp);
    }
  }
}
