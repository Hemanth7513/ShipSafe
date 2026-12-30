/**
 * Isomorphic (Node + browser) JWT decoder for in-memory token inspection.
 */

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
}

function decodeBase64UrlUtf8(segment: string): string {
  let b64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) {
    b64 += '=';
  }

  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }

  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function decodeJwtParts(token: string): DecodedJwt | null {
  try {
    const parts = token.trim().split('.');
    if (parts.length !== 3 || !parts[0] || !parts[1]) return null;

    const header = JSON.parse(decodeBase64UrlUtf8(parts[0])) as Record<string, unknown>;
    const payload = JSON.parse(decodeBase64UrlUtf8(parts[1])) as Record<string, unknown>;
    return { header, payload, signature: parts[2] };
  } catch {
    return null;
  }
}

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  return decodeJwtParts(token)?.payload ?? null;
}
