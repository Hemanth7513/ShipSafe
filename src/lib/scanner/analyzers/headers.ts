import { Finding } from '@/lib/types/scan';

export interface HeaderAnalysisInput {
  url: string;
  headers: Record<string, string | string[] | undefined>;
}

function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string | undefined {
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      if (Array.isArray(value)) return value.join(', ');
      return value;
    }
  }
  return undefined;
}

function getSetCookieHeaders(
  headers: Record<string, string | string[] | undefined>
): string[] {
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === 'set-cookie') {
      if (Array.isArray(value)) return value;
      if (typeof value === 'string') return [value];
    }
  }
  return [];
}

/**
 * Analyzes HTTP response headers and cookies against OWASP Top 10 (2021) & OWASP ASVS v4.0.
 */
export function analyzeHeadersAndCookies(input: HeaderAnalysisInput): Finding[] {
  const { url, headers } = input;
  const findings: Finding[] = [];
  const isHttps = url.toLowerCase().startsWith('https:');

  const csp = getHeaderValue(headers, 'content-security-policy');
  const hsts = getHeaderValue(headers, 'strict-transport-security');
  const xfo = getHeaderValue(headers, 'x-frame-options');
  const xcto = getHeaderValue(headers, 'x-content-type-options');
  const referrerPolicy = getHeaderValue(headers, 'referrer-policy');
  const xPoweredBy = getHeaderValue(headers, 'x-powered-by');
  const serverHeader = getHeaderValue(headers, 'server');
  const corsOrigin = getHeaderValue(headers, 'access-control-allow-origin')?.trim();
  const corsCredentials = getHeaderValue(headers, 'access-control-allow-credentials')?.trim();

  // 1. Content-Security-Policy (CSP) — OWASP A05:2021 / ASVS V14.4.3
  if (!csp) {
    findings.push({
      id: 'HDR-MISSING-CSP',
      category: 'headers',
      severity: 'medium',
      deduction: 12,
      title: 'Missing Content-Security-Policy (CSP)',
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.3)',
      impact: 'Without a Content-Security-Policy, the browser cannot restrict script execution origins, leaving the application vulnerable to Cross-Site Scripting (XSS) and malicious data injection.',
      remediationSummary: "Add a Content-Security-Policy header restricting script-src (without unsafe-inline or unsafe-eval), object-src 'none', base-uri 'self', and frame-ancestors 'none'.",
      fixPrompt: `Add an OWASP-compliant Content-Security-Policy header to my Next.js (next.config.mjs) configuration.
Use default-src 'self', nonce-based script-src (without 'unsafe-inline' or 'unsafe-eval'), object-src 'none', base-uri 'self', and frame-ancestors 'none'.`
    });
  } else {
    const scriptSrcMatch = csp.match(/(?:^|;)\s*script-src\s+([^;]+)/i);
    const defaultSrcMatch = csp.match(/(?:^|;)\s*default-src\s+([^;]+)/i);
    const effectiveScriptDirective = scriptSrcMatch
      ? scriptSrcMatch[1]
      : defaultSrcMatch
      ? defaultSrcMatch[1]
      : csp;

    const hasScriptNonceOrHash = /(?:^|\s)'?(?:nonce-|sha256-|sha384-|sha512-)/i.test(
      effectiveScriptDirective
    );

    if (
      effectiveScriptDirective.includes("'unsafe-inline'") &&
      !hasScriptNonceOrHash
    ) {
      findings.push({
        id: 'HDR-WEAK-CSP-UNSAFE-INLINE',
        category: 'headers',
        severity: 'low',
        deduction: 5,
        title: 'Weak Content-Security-Policy (unsafe-inline in script-src)',
        owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.3)',
        impact: "Using 'unsafe-inline' in script-src without cryptographic nonces or hashes allows inline script injection, reducing CSP defense effectiveness against XSS.",
        remediationSummary: 'Migrate to strict nonce-based CSP or remove unsafe-inline from script-src directives.',
        maskedEvidence: csp.slice(0, 100) + (csp.length > 100 ? '...' : ''),
        fixPrompt: `My CSP uses 'unsafe-inline' in script-src. Show me how to configure a nonce-based Content-Security-Policy in Next.js App Router middleware to eliminate 'unsafe-inline'.`
      });
    }

    if (effectiveScriptDirective.includes("'unsafe-eval'")) {
      findings.push({
        id: 'HDR-WEAK-CSP-UNSAFE-EVAL',
        category: 'headers',
        severity: 'low',
        deduction: 5,
        title: "Weak Content-Security-Policy ('unsafe-eval' in script-src)",
        owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.3)',
        impact: "Allowing 'unsafe-eval' permits dynamic string-to-code execution (eval, new Function), expanding XSS gadget surfaces.",
        remediationSummary: "Remove 'unsafe-eval' from production Content-Security-Policy script-src directives.",
        maskedEvidence: csp.slice(0, 100) + (csp.length > 100 ? '...' : ''),
        fixPrompt: `My production Content-Security-Policy includes 'unsafe-eval' in script-src. Show me how to remove 'unsafe-eval' in production while keeping development tooling working if needed.`
      });
    }

    if (/(?:^|\s)\*(?:\s|$)/.test(effectiveScriptDirective)) {
      findings.push({
        id: 'HDR-WEAK-CSP-WILDCARD',
        category: 'headers',
        severity: 'medium',
        deduction: 10,
        title: 'Weak Content-Security-Policy (Wildcard * in script-src)',
        owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.3)',
        impact: 'A wildcard (*) in script-src allows scripts to be loaded from any external origin, negating CSP script origin restrictions.',
        remediationSummary: "Replace wildcard * in script-src with 'self' and explicit trusted script origins.",
        maskedEvidence: csp.slice(0, 100) + (csp.length > 100 ? '...' : ''),
        fixPrompt: `My Content-Security-Policy uses a wildcard (*) in script-src. Replace it with 'self' and explicit trusted origins.`
      });
    }

    if (/(?:^|\s)data:/i.test(effectiveScriptDirective)) {
      findings.push({
        id: 'HDR-WEAK-CSP-DATA-URI',
        category: 'headers',
        severity: 'medium',
        deduction: 10,
        title: 'Weak Content-Security-Policy (data: URI in script-src)',
        owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.3)',
        impact: 'Allowing data: URIs in script-src permits attackers to execute arbitrary inline scripts encoded as base64 data URLs.',
        remediationSummary: 'Remove data: from script-src and default-src directives.',
        maskedEvidence: csp.slice(0, 100) + (csp.length > 100 ? '...' : ''),
        fixPrompt: `Remove data: from my Content-Security-Policy script-src directive.`
      });
    }
  }

  // 2. Strict-Transport-Security (HSTS) — OWASP A02:2021 / ASVS V14.4.5
  if (isHttps) {
    if (!hsts) {
      findings.push({
        id: 'HDR-MISSING-HSTS',
        category: 'headers',
        severity: 'medium',
        deduction: 12,
        title: 'Missing Strict-Transport-Security (HSTS)',
        owaspMapping: 'OWASP A02:2021 - Cryptographic Failures (ASVS V14.4.5)',
        impact: 'Without HSTS, users are vulnerable to SSL-stripping and man-in-the-middle downgrade attacks when visiting via http:// before redirection.',
        remediationSummary: 'Set Strict-Transport-Security: max-age=63072000; includeSubDomains; preload.',
        fixPrompt: `Configure Strict-Transport-Security in my Next.js headers with max-age=63072000; includeSubDomains; preload.`
      });
    } else {
      const maxAgeMatch = hsts.match(/max-age=(\d+)/i);
      const maxAge = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 0;
      if (!maxAgeMatch || maxAge < 31536000) {
        findings.push({
          id: 'HDR-SHORT-HSTS',
          category: 'headers',
          severity: 'low',
          deduction: 5,
          title: 'HSTS Duration Below Recommended Minimum (< 1 year)',
          owaspMapping: 'OWASP A02:2021 - Cryptographic Failures (ASVS V14.4.5)',
          impact: 'HSTS with a missing or short max-age (< 31536000s / 1 year) does not provide persistent protection against protocol downgrade attacks.',
          remediationSummary: 'Increase max-age to at least 31536000 (1 year) or 63072000 (2 years) with includeSubDomains.',
          maskedEvidence: hsts,
          fixPrompt: `Update my Strict-Transport-Security header to max-age=63072000; includeSubDomains; preload.`
        });
      } else if (!/includesubdomains/i.test(hsts)) {
        findings.push({
          id: 'HDR-HSTS-NO-SUBDOMAINS',
          category: 'headers',
          severity: 'low',
          deduction: 3,
          title: 'HSTS Missing includeSubDomains Directive',
          owaspMapping: 'OWASP A02:2021 - Cryptographic Failures (ASVS V14.4.5)',
          impact: 'Without includeSubDomains, subdomains remain vulnerable to SSL-stripping and cookie injection over HTTP.',
          remediationSummary: 'Append includeSubDomains to Strict-Transport-Security.',
          maskedEvidence: hsts,
          fixPrompt: `Add includeSubDomains to my Strict-Transport-Security header.`
        });
      }
    }
  }

  // 3. Anti-Clickjacking (X-Frame-Options or CSP frame-ancestors) — OWASP A05:2021 / ASVS V14.4.7
  const hasCspFrameAncestors = Boolean(csp && /frame-ancestors/i.test(csp));
  if (!xfo && !hasCspFrameAncestors) {
    findings.push({
      id: 'HDR-MISSING-FRAME-OPTIONS',
      category: 'headers',
      severity: 'medium',
      deduction: 10,
      title: 'Missing Anti-Clickjacking Protection (X-Frame-Options / frame-ancestors)',
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.7)',
      impact: 'Allows third-party websites to frame this app in an invisible iframe, enabling Clickjacking attacks where users are tricked into clicking sensitive buttons.',
      remediationSummary: "Add X-Frame-Options: DENY and Content-Security-Policy frame-ancestors 'none' (or 'self' if framing is required).",
      fixPrompt: `Add X-Frame-Options: DENY and CSP frame-ancestors 'none' to my server response headers.`
    });
  }

  // 4. X-Content-Type-Options — OWASP A05:2021 / ASVS V14.4.4
  if (!xcto || xcto.trim().toLowerCase() !== 'nosniff') {
    findings.push({
      id: 'HDR-MISSING-CONTENT-TYPE-OPTIONS',
      category: 'headers',
      severity: 'low',
      deduction: 5,
      title: 'Missing X-Content-Type-Options: nosniff',
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.4)',
      impact: 'Without nosniff, browsers may attempt to MIME-sniff non-executable file types into executable scripts, enabling drive-by code execution.',
      remediationSummary: 'Add X-Content-Type-Options: nosniff header.',
      fixPrompt: `Configure X-Content-Type-Options: nosniff on all routes in my application.`
    });
  }

  // 5. Referrer-Policy — OWASP A05:2021 / ASVS V14.4.6
  if (!referrerPolicy) {
    findings.push({
      id: 'HDR-MISSING-REFERRER-POLICY',
      category: 'headers',
      severity: 'low',
      deduction: 5,
      title: 'Missing Referrer-Policy Header',
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.6)',
      impact: 'Full URLs including sensitive query parameters or internal IDs may be leaked to third-party domains when navigating outbound links.',
      remediationSummary: 'Add Referrer-Policy: strict-origin-when-cross-origin (or no-referrer).',
      fixPrompt: `Add Referrer-Policy: strict-origin-when-cross-origin to my HTTP response headers.`
    });
  } else {
    const lowerRef = referrerPolicy.toLowerCase();
    if (lowerRef.includes('unsafe-url') || lowerRef.includes('no-referrer-when-downgrade')) {
      findings.push({
        id: 'HDR-UNSAFE-REFERRER-POLICY',
        category: 'headers',
        severity: 'low',
        deduction: 5,
        title: `Insecure Referrer-Policy: ${referrerPolicy.trim()}`,
        owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.4.6)',
        impact: 'Permissive Referrer-Policy values leak full paths and query parameters (such as tokens or IDs) to external third-party origins.',
        remediationSummary: 'Change Referrer-Policy to strict-origin-when-cross-origin or no-referrer.',
        maskedEvidence: referrerPolicy,
        fixPrompt: `Change my Referrer-Policy header to strict-origin-when-cross-origin.`
      });
    }
  }

  // 6. Technology Disclosure Headers — OWASP A05:2021 / ASVS V14.3.3
  if (xPoweredBy) {
    findings.push({
      id: 'HDR-LEAK-POWERED-BY',
      category: 'headers',
      severity: 'low',
      deduction: 5,
      title: `Technology Disclosure via X-Powered-By: ${xPoweredBy}`,
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.3.3)',
      impact: 'Explicitly discloses underlying backend frameworks (e.g. Express, Next.js), helping attackers target known version-specific exploits.',
      remediationSummary: 'Suppress X-Powered-By (e.g., poweredByHeader: false in Next.js or app.disable("x-powered-by") in Express).',
      maskedEvidence: xPoweredBy,
      fixPrompt: `Disable the X-Powered-By response header in my server configuration.`
    });
  }

  if (serverHeader && /[0-9]+\.[0-9]+/i.test(serverHeader)) {
    findings.push({
      id: 'HDR-VERBOSE-SERVER-BANNER',
      category: 'headers',
      severity: 'low',
      deduction: 5,
      title: `Verbose Server Version Banner: ${serverHeader}`,
      owaspMapping: 'OWASP A05:2021 - Security Misconfiguration (ASVS V14.3.3)',
      impact: 'Exposes exact web server software versions, allowing attackers to check vulnerability databases (CVEs) for targeted exploits.',
      remediationSummary: 'Configure web server to suppress version details (e.g. server_tokens off in Nginx).',
      maskedEvidence: serverHeader,
      fixPrompt: `Suppress verbose server version numbers from my web server response headers.`
    });
  }

  // 7. CORS Configuration — OWASP A01:2021 / ASVS V14.5.3
  if (corsOrigin === '*' && corsCredentials?.toLowerCase() === 'true') {
    findings.push({
      id: 'CORS-WILDCARD-WITH-CREDENTIALS',
      category: 'cors',
      severity: 'high',
      deduction: 25,
      title: 'Dangerous CORS: Wildcard Origin Combined with Credentials',
      owaspMapping: 'OWASP A01:2021 - Broken Access Control (ASVS V14.5.3)',
      impact: 'Allowing all origins (*) while allowing credentials (true) enables malicious third-party websites to make authenticated requests and read sensitive user responses.',
      remediationSummary: 'Validate the Origin header against an explicit allowlist instead of wildcard * when allowing credentials.',
      fixPrompt: `My CORS configuration permits Access-Control-Allow-Origin: * alongside Access-Control-Allow-Credentials: true.
Fix this by validating incoming Origin headers against a strict allowlist of trusted origins.`
    });
  } else if (corsOrigin?.toLowerCase() === 'null') {
    const withCreds = corsCredentials?.toLowerCase() === 'true';
    findings.push({
      id: withCreds ? 'CORS-NULL-ORIGIN-WITH-CREDENTIALS' : 'CORS-NULL-ORIGIN',
      category: 'cors',
      severity: withCreds ? 'high' : 'medium',
      deduction: withCreds ? 25 : 10,
      title: withCreds
        ? 'Dangerous CORS: Null Origin Allowed with Credentials'
        : 'Insecure CORS: Null Origin Allowed',
      owaspMapping: 'OWASP A01:2021 - Broken Access Control (ASVS V14.5.3)',
      impact: 'Sandboxed iframes and local contexts send Origin: null. Trusting "null" allows untrusted sandboxed pages to read responses across origins.',
      remediationSummary: 'Reject "null" origins in CORS middleware and restrict Access-Control-Allow-Origin to an explicit HTTPS allowlist.',
      fixPrompt: `My CORS configuration allows Access-Control-Allow-Origin: null. Fix this by rejecting null origins and matching only explicit trusted HTTPS origins.`
    });
  }

  // 8. Cookie Hygiene (Set-Cookie attribute parsing) — OWASP A05:2021 / ASVS V3.4
  const setCookies = getSetCookieHeaders(headers);
  for (const cookieStr of setCookies) {
    const rawParts = cookieStr.split(';');
    const cookieNamePart = rawParts[0] || '';
    const cookieNameMatch = cookieNamePart.match(/^([^=]+)=/);
    const cookieName = cookieNameMatch ? cookieNameMatch[1].trim() : 'Cookie';
    const attrs = rawParts.slice(1).map((a) => a.trim().toLowerCase());

    const hasHttpOnly = attrs.includes('httponly');
    const hasSecure = attrs.includes('secure');
    const sameSiteAttr = attrs.find((a) => a === 'samesite' || a.startsWith('samesite='));
    const isSameSiteNone = sameSiteAttr === 'samesite=none';
    const isAuthCookie = /(sess|token|auth|jwt|sid|key|csrf|xsrf|refresh|id_token)/i.test(
      cookieName
    );

    if (isAuthCookie && !hasHttpOnly) {
      findings.push({
        id: `COOKIE-MISSING-HTTPONLY-${cookieName.toUpperCase()}`,
        category: 'cookies',
        severity: 'high',
        deduction: 25,
        title: `Auth Cookie "${cookieName}" Missing HttpOnly Flag`,
        owaspMapping: 'OWASP ASVS V3.4.2 - Cookie Security',
        impact: `Because "${cookieName}" lacks the HttpOnly directive, client-side JavaScript or an XSS vulnerability can read this authentication token and hijack the user session.`,
        remediationSummary: 'Add the HttpOnly directive to all session and authentication cookies.',
        fixPrompt: `Ensure the cookie "${cookieName}" is set with httpOnly: true, secure: true, and sameSite: 'lax' (or 'strict') in server cookie options.`
      });
    }

    if ((isHttps || isSameSiteNone) && !hasSecure) {
      findings.push({
        id: `COOKIE-MISSING-SECURE-${cookieName.toUpperCase()}`,
        category: 'cookies',
        severity: 'medium',
        deduction: 10,
        title: `Cookie "${cookieName}" Missing Secure Flag`,
        owaspMapping: 'OWASP ASVS V3.4.1 - Cookie Security',
        impact: isSameSiteNone
          ? 'Cookies with SameSite=None without the Secure flag are rejected by modern browsers and risk cleartext transmission.'
          : 'Cookies without the Secure flag can be transmitted in cleartext over unencrypted HTTP, risking interception.',
        remediationSummary: 'Add the Secure flag to all cookies served over HTTPS or using SameSite=None.',
        fixPrompt: `Ensure my cookie "${cookieName}" has secure: true enabled in production.`
      });
    }

    if (!sameSiteAttr) {
      findings.push({
        id: `COOKIE-MISSING-SAMESITE-${cookieName.toUpperCase()}`,
        category: 'cookies',
        severity: 'medium',
        deduction: 10,
        title: `Cookie "${cookieName}" Missing SameSite Attribute`,
        owaspMapping: 'OWASP ASVS V3.4.3 - Cookie Security',
        impact: 'Cookies without SameSite flags may be sent in cross-site requests, exposing the application to Cross-Site Request Forgery (CSRF).',
        remediationSummary: 'Add SameSite=Lax or SameSite=Strict to cookie directives.',
        fixPrompt: `Set sameSite: 'lax' (or 'strict') along with httpOnly: true and secure: true on the "${cookieName}" cookie.`
      });
    }
  }

  return findings;
}
