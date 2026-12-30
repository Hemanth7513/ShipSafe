import http from 'http';
import https from 'https';
import type dns from 'dns';
import { validateUrlForSSRF } from '../ssrf/guard';

export interface FetchResult {
  status: number;
  headers: Record<string, string | string[]>;
  body: string;
  finalUrl: string;
}

const DEFAULT_TIMEOUT_MS = 5000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MB hard cap per fetched resource

function createAbortError(message: string): Error {
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

/**
 * Executes a single HTTP/HTTPS GET pinned directly to the pre-validated public IP(s)
 * to eliminate DNS rebinding (TOCTOU) and enforce a strict streaming byte cap.
 */
function pinnedGetRequest(
  targetUrl: URL,
  pinnedIps: Array<{ address: string; family: 4 | 6 }>,
  timeoutMs: number,
  maxBytes: number,
  signal?: AbortSignal
): Promise<{ status: number; headers: Record<string, string | string[]>; body: string }> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError('Scan cancelled.'));
      return;
    }

    const isHttps = targetUrl.protocol === 'https:';
    const transport = isHttps ? https : http;
    const primary = pinnedIps[0];
    const cleanHost = targetUrl.hostname.replace(/^\[|\]$/g, '');

    let settled = false;
    const finish = (err: Error | null, res?: { status: number; headers: Record<string, string | string[]>; body: string }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
      if (err) reject(err);
      else if (res) resolve(res);
    };

    const customLookup = (
      _hostname: string,
      options: dns.LookupOptions,
      callback: (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void
    ) => {
      if (options && options.all) {
        callback(null, pinnedIps.map((ip) => ({ address: ip.address, family: ip.family })));
      } else {
        callback(null, primary.address, primary.family);
      }
    };

    const req = transport.request(
      {
        protocol: targetUrl.protocol,
        hostname: cleanHost,
        port: targetUrl.port ? Number(targetUrl.port) : isHttps ? 443 : 80,
        path: `${targetUrl.pathname}${targetUrl.search}`,
        method: 'GET',
        servername: isHttps ? cleanHost : undefined,
        lookup: customLookup as unknown as typeof dns.lookup,
        headers: {
          'User-Agent': 'ShipSafe-Hygiene-Auditor/1.0 (+https://shipsafe.dev; passive security check)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Encoding': 'identity',
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const headersRecord: Record<string, string | string[]> = {};

        for (const [key, value] of Object.entries(res.headers)) {
          if (value !== undefined) {
            headersRecord[key.toLowerCase()] = value;
          }
        }

        // Redirect responses don't need body buffering
        if ([301, 302, 303, 307, 308].includes(status)) {
          res.resume();
          finish(null, { status, headers: headersRecord, body: '' });
          return;
        }

        const contentLengthRaw = headersRecord['content-length'];
        const contentLengthStr = Array.isArray(contentLengthRaw) ? contentLengthRaw[0] : contentLengthRaw;
        if (contentLengthStr) {
          const declaredLen = parseInt(contentLengthStr, 10);
          if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
            req.destroy();
            finish(new Error(`Response size (${declaredLen} bytes) exceeds 2 MB safety limit.`));
            return;
          }
        }

        const chunks: Buffer[] = [];
        let totalReceived = 0;

        res.on('data', (chunk: Buffer | string) => {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          totalReceived += buf.length;
          if (totalReceived > maxBytes) {
            res.destroy();
            req.destroy();
            finish(new Error('Response exceeded 2 MB safety limit.'));
            return;
          }
          chunks.push(buf);
        });

        res.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8');
          finish(null, { status, headers: headersRecord, body });
        });

        res.on('error', (err) => {
          finish(err instanceof Error ? err : new Error('Response stream error.'));
        });
      }
    );

    const onExternalAbort = () => {
      req.destroy();
      finish(createAbortError('Scan cancelled.'));
    };

    if (signal) {
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const timeoutId = setTimeout(() => {
      req.destroy();
      finish(new Error(`Request timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    req.on('error', (err) => {
      if (signal?.aborted) {
        finish(createAbortError('Scan cancelled.'));
      } else {
        finish(err instanceof Error ? err : new Error('Network request failed.'));
      }
    });

    req.end();
  });
}

/**
 * Sandboxed safe fetcher that manually intercepts redirects, verifies SSRF
 * boundaries on EVERY redirect hop, pins TCP sockets to validated public IPs
 * (anti-DNS-rebinding), and enforces a strict 2 MB streaming body cap.
 */
export async function safeFetch(
  rawUrl: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxRedirects = 5,
  signal?: AbortSignal,
  maxResponseBytes = MAX_RESPONSE_BYTES
): Promise<FetchResult> {
  let currentUrl = rawUrl;
  let redirectsRemaining = maxRedirects;

  while (redirectsRemaining >= 0) {
    if (signal?.aborted) {
      throw createAbortError('Scan cancelled.');
    }

    const ssrfCheck = await validateUrlForSSRF(currentUrl);
    if (!ssrfCheck.allowed || !ssrfCheck.resolvedIps || ssrfCheck.resolvedIps.length === 0) {
      throw new Error(`SSRF Guard blocked request: ${ssrfCheck.error || 'Target blocked.'}`);
    }

    const parsedCurrent = new URL(currentUrl);
    const res = await pinnedGetRequest(
      parsedCurrent,
      ssrfCheck.resolvedIps,
      timeoutMs,
      maxResponseBytes,
      signal
    );

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const locHeader = res.headers['location'];
      const location = Array.isArray(locHeader) ? locHeader[0] : locHeader;
      if (!location) {
        throw new Error(`Received redirect status ${res.status} with no Location header.`);
      }

      currentUrl = new URL(location, currentUrl).toString();
      redirectsRemaining--;
      continue;
    }

    return {
      status: res.status,
      headers: res.headers,
      body: res.body,
      finalUrl: currentUrl,
    };
  }

  throw new Error(`Exceeded maximum redirect limit (${maxRedirects}).`);
}

// Re-export framework detection & master orchestrator
export { detectFramework, runPassiveAudit as executePassiveScan } from '../orchestrator';
