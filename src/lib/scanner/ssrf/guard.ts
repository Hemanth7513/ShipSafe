import dns from 'dns/promises';
import net from 'net';
import { SSRFValidationResult } from '@/lib/types/scan';
import { isPrivateIPv4, isPrivateIPv6 } from './ip-ranges';

export { isPrivateIPv4, isPrivateIPv6 };

/**
 * Comprehensive SSRF Validator
 * Validates protocol, port, hostname, and resolves DNS to ensure the destination
 * IP address is strictly a publicly routable address.
 */
export async function validateUrlForSSRF(rawUrl: string): Promise<SSRFValidationResult> {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return { allowed: false, error: 'Invalid URL format provided.' };
  }

  // 1. Strict Protocol Whitelist (HTTP/HTTPS only)
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return {
      allowed: false,
      error: `Forbidden protocol "${parsedUrl.protocol}". Only http: and https: are permitted.`,
    };
  }

  // 2. Reject embedded user credentials (e.g., http://user:pass@evil.com)
  if (parsedUrl.username || parsedUrl.password) {
    return {
      allowed: false,
      error: 'URLs containing embedded authentication credentials are not permitted.',
    };
  }

  // 3. Strict Port Restriction (Default 80, 443 only)
  if (parsedUrl.port && parsedUrl.port !== '80' && parsedUrl.port !== '443') {
    return {
      allowed: false,
      error: `Forbidden port "${parsedUrl.port}". Scans are strictly restricted to standard web ports (80, 443).`,
    };
  }

  const rawHostname = parsedUrl.hostname.toLowerCase();
  const hostname = rawHostname.replace(/^\[|\]$/g, '');

  // 4. Immediate localhost / special name blocking
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === '0.0.0.0'
  ) {
    return {
      allowed: false,
      hostname,
      error: `Access to local/internal hostname "${hostname}" is prohibited.`,
    };
  }

  // 5. If hostname is directly an IP literal (IPv4 or bracketed IPv6)
  const ipType = net.isIP(hostname);
  if (ipType === 4) {
    if (isPrivateIPv4(hostname)) {
      return {
        allowed: false,
        resolvedIp: hostname,
        hostname,
        error: `IP address "${hostname}" belongs to a private or restricted network range.`,
      };
    }
    return {
      allowed: true,
      resolvedIp: hostname,
      resolvedIps: [{ address: hostname, family: 4 }],
      hostname,
    };
  }

  if (ipType === 6) {
    if (isPrivateIPv6(hostname)) {
      return {
        allowed: false,
        resolvedIp: hostname,
        hostname,
        error: `IPv6 address "${hostname}" belongs to a private or restricted network range.`,
      };
    }
    return {
      allowed: true,
      resolvedIp: hostname,
      resolvedIps: [{ address: hostname, family: 6 }],
      hostname,
    };
  }

  // 6. DNS Resolution with Anti-DNS-Rebinding validation
  try {
    const addresses = await dns.lookup(hostname, { all: true });

    if (!addresses || addresses.length === 0) {
      return { allowed: false, hostname, error: `Could not resolve hostname "${hostname}".` };
    }

    const verifiedIps: Array<{ address: string; family: 4 | 6 }> = [];

    // Verify EVERY resolved IP. If any resolved IP is private/internal, reject the request!
    for (const record of addresses) {
      const { address, family } = record;

      if (family === 4 && isPrivateIPv4(address)) {
        return {
          allowed: false,
          resolvedIp: address,
          hostname,
          error: `Domain "${hostname}" resolved to restricted internal IP ${address}. Request blocked.`,
        };
      }

      if (family === 6 && isPrivateIPv6(address)) {
        return {
          allowed: false,
          resolvedIp: address,
          hostname,
          error: `Domain "${hostname}" resolved to restricted IPv6 address ${address}. Request blocked.`,
        };
      }

      if (family === 4 || family === 6) {
        verifiedIps.push({ address, family });
      }
    }

    if (verifiedIps.length === 0) {
      return { allowed: false, hostname, error: `No valid IP addresses resolved for "${hostname}".` };
    }

    return {
      allowed: true,
      resolvedIp: verifiedIps[0].address,
      resolvedIps: verifiedIps,
      hostname,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'DNS lookup failed';
    return { allowed: false, hostname, error: `DNS resolution failed: ${message}` };
  }
}
