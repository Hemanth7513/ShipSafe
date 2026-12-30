/**
 * Pure IPv4 / IPv6 RFC 6890 & RFC 1918 range checks shared by server SSRF guard and client playground.
 */

export interface IpClassification {
  isBlocked: boolean;
  cidr: string;
  reason: string;
  mitigation: string;
}

export function isValidIPv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

export function classifyIPv4(ip: string): IpClassification {
  if (!isValidIPv4(ip)) {
    return {
      isBlocked: true,
      cidr: 'Malformed IPv4',
      reason: 'Malformed IPv4 address is treated as unsafe by default.',
      mitigation: 'Request aborted before socket connection.',
    };
  }

  const [a, b, c] = ip.split('.').map((p) => parseInt(p, 10));

  if (a === 0) {
    return {
      isBlocked: true,
      cidr: '0.0.0.0/8 (Current Network)',
      reason: 'RFC 6890: Non-routable current-network address.',
      mitigation: 'Blocked before connection.',
    };
  }
  if (a === 10) {
    return {
      isBlocked: true,
      cidr: '10.0.0.0/8 (RFC 1918 Private)',
      reason: 'Private VPC/enterprise network range.',
      mitigation: 'Blocks SSRF probes to internal services.',
    };
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return {
      isBlocked: true,
      cidr: '100.64.0.0/10 (RFC 6598 CGNAT)',
      reason: 'Carrier-grade NAT shared address space.',
      mitigation: 'Blocked before connection.',
    };
  }
  if (a === 127) {
    return {
      isBlocked: true,
      cidr: '127.0.0.0/8 (RFC 6890 Loopback)',
      reason: 'Loopback interface targeting local host services.',
      mitigation: 'Prevents scanning host loopback ports.',
    };
  }
  if (a === 169 && b === 254) {
    return {
      isBlocked: true,
      cidr: '169.254.0.0/16 (RFC 3927 Link-Local / Metadata)',
      reason: 'Link-local & cloud instance metadata (IMDS) range.',
      mitigation: 'Blocks cloud metadata credential theft.',
    };
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return {
      isBlocked: true,
      cidr: '172.16.0.0/12 (RFC 1918 Private)',
      reason: 'Private container and VPC subnet range.',
      mitigation: 'Blocks internal network lateral probing.',
    };
  }
  if (a === 192 && b === 0 && c === 0) {
    return {
      isBlocked: true,
      cidr: '192.0.0.0/24 (IETF Protocol Assignments)',
      reason: 'Reserved IETF protocol assignment block.',
      mitigation: 'Blocked before connection.',
    };
  }
  if (a === 192 && b === 0 && c === 2) {
    return {
      isBlocked: true,
      cidr: '192.0.2.0/24 (TEST-NET-1)',
      reason: 'Documentation/test network block.',
      mitigation: 'Blocked before connection.',
    };
  }
  if (a === 192 && b === 168) {
    return {
      isBlocked: true,
      cidr: '192.168.0.0/16 (RFC 1918 Private)',
      reason: 'Private LAN subnet.',
      mitigation: 'Blocks intranet service probing.',
    };
  }
  if (a === 198 && (b === 18 || b === 19)) {
    return {
      isBlocked: true,
      cidr: '198.18.0.0/15 (Benchmarking)',
      reason: 'Reserved network benchmarking range.',
      mitigation: 'Blocked before connection.',
    };
  }
  if (a === 198 && b === 51 && c === 100) {
    return {
      isBlocked: true,
      cidr: '198.51.100.0/24 (TEST-NET-2)',
      reason: 'Documentation/test network block.',
      mitigation: 'Blocked before connection.',
    };
  }
  if (a === 203 && b === 0 && c === 113) {
    return {
      isBlocked: true,
      cidr: '203.0.113.0/24 (TEST-NET-3)',
      reason: 'Documentation/test network block.',
      mitigation: 'Blocked before connection.',
    };
  }
  if (a >= 224 && a <= 239) {
    return {
      isBlocked: true,
      cidr: '224.0.0.0/4 (RFC 5771 Multicast)',
      reason: 'Multicast address space.',
      mitigation: 'Multicast traffic rejected.',
    };
  }
  if (a >= 240) {
    return {
      isBlocked: true,
      cidr: '240.0.0.0/4 (Reserved)',
      reason: 'RFC 1112 reserved address space.',
      mitigation: 'Blocked before connection.',
    };
  }

  return {
    isBlocked: false,
    cidr: 'Public IPv4 (Routable)',
    reason: 'Globally routable IPv4 address eligible for passive HTTP inspection.',
    mitigation: 'Permitted with per-redirect hop revalidation.',
  };
}

export function isPrivateIPv4(ip: string): boolean {
  return classifyIPv4(ip).isBlocked;
}

export function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.replace(/^\[|\]$/g, '').toLowerCase().trim();

  if (normalized === '::1' || normalized === '::') return true;

  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or hex ::ffff:7f00:1)
  if (normalized.includes('::ffff:')) {
    const rawIpv4 = normalized.split('::ffff:')[1];
    if (isValidIPv4(rawIpv4)) {
      return isPrivateIPv4(rawIpv4);
    }
    return true;
  }

  // IPv4-compatible IPv6 (::127.0.0.1)
  if (normalized.startsWith('::') && isValidIPv4(normalized.slice(2))) {
    return isPrivateIPv4(normalized.slice(2));
  }

  // Unique Local Address (ULA) fc00::/7
  if (/^f[cd][0-9a-f]{2}:/i.test(normalized)) return true;

  // Link-Local Unicast fe80::/10
  if (/^fe[89ab][0-9a-f]:/i.test(normalized)) return true;

  // Multicast ff00::/8
  if (/^ff[0-9a-f]{2}:/i.test(normalized)) return true;

  // Documentation 2001:db8::/32
  if (normalized.startsWith('2001:db8:')) return true;

  // NAT64 64:ff9b::/96 & 64:ff9b:1::/48
  if (normalized.startsWith('64:ff9b:')) return true;

  // 6to4 2002::/16 (can embed private IPv4 in bits 16..47)
  if (normalized.startsWith('2002:')) return true;

  // Discard prefix 100::/64
  if (normalized.startsWith('100:')) return true;

  return false;
}

export function evaluateTargetForPreview(input: string): IpClassification {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed) {
    return {
      isBlocked: true,
      cidr: 'Empty Target',
      reason: 'No hostname or IP address provided.',
      mitigation: 'Enter an IPv4, IPv6, or domain name.',
    };
  }

  if (isValidIPv4(trimmed)) {
    return classifyIPv4(trimmed);
  }

  if (trimmed.includes(':')) {
    const blocked = isPrivateIPv6(trimmed);
    return blocked
      ? {
          isBlocked: true,
          cidr: 'Restricted IPv6 Range',
          reason: 'Loopback, link-local, unique-local, or IPv4-mapped private IPv6 address.',
          mitigation: 'Blocked before socket connection.',
        }
      : {
          isBlocked: false,
          cidr: 'Public IPv6 (Routable)',
          reason: 'Globally routable IPv6 address.',
          mitigation: 'Permitted with per-redirect hop revalidation.',
        };
  }

  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return {
      isBlocked: true,
      cidr: 'Local / Internal Hostname',
      reason: 'Local and internal hostnames are blocked unconditionally.',
      mitigation: 'Rejected prior to DNS lookup.',
    };
  }

  return {
    isBlocked: false,
    cidr: 'Public Hostname (DNS Checked)',
    reason: 'Domain will be resolved via DNS and every returned IP checked against CIDR blocklists.',
    mitigation: 'Per-hop DNS revalidation prevents DNS rebinding.',
  };
}
