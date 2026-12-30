import { NextRequest } from 'next/server';

/**
 * Sliding-window rate limiter & per-IP concurrency guard with automatic memory cleanup.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const ipStore = new Map<string, RateLimitEntry>();
const activeScansByIp = new Map<string, number>();

const MAX_SCANS_PER_WINDOW = 10;
const MAX_CONCURRENT_PER_IP = 2;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour sliding window
const MAX_TRACKED_IPS = 10_000; // Hard cap on memory to prevent memory exhaustion DoS
let lastPrunedAt = 0;
const PRUNE_INTERVAL_MS = 60 * 1000; // Prune at most once per minute

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
}

export function pruneExpiredEntries(now = Date.now()): number {
  let pruned = 0;
  for (const [ip, entry] of ipStore.entries()) {
    if (now > entry.resetAt) {
      ipStore.delete(ip);
      pruned++;
    }
  }
  lastPrunedAt = now;
  return pruned;
}

export function resetRateLimits(): void {
  ipStore.clear();
  activeScansByIp.clear();
  lastPrunedAt = 0;
}

export function getTrackedIpCount(): number {
  return ipStore.size;
}

export function acquireScanSlot(ip: string): boolean {
  const active = activeScansByIp.get(ip) || 0;
  if (active >= MAX_CONCURRENT_PER_IP) {
    return false;
  }
  activeScansByIp.set(ip, active + 1);
  return true;
}

export function releaseScanSlot(ip: string): void {
  const active = activeScansByIp.get(ip) || 0;
  if (active <= 1) {
    activeScansByIp.delete(ip);
  } else {
    activeScansByIp.set(ip, active - 1);
  }
}

export function checkRateLimit(ip: string): RateLimitResult {
  const now = Date.now();

  if (now - lastPrunedAt > PRUNE_INTERVAL_MS || ipStore.size >= MAX_TRACKED_IPS) {
    pruneExpiredEntries(now);

    if (ipStore.size >= MAX_TRACKED_IPS) {
      const keysToDelete = Array.from(ipStore.keys()).slice(0, Math.floor(MAX_TRACKED_IPS * 0.2));
      for (const k of keysToDelete) {
        ipStore.delete(k);
      }
    }
  }

  const entry = ipStore.get(ip);

  if (!entry || now > entry.resetAt) {
    ipStore.set(ip, {
      count: 1,
      resetAt: now + WINDOW_MS,
    });
    return {
      allowed: true,
      remaining: MAX_SCANS_PER_WINDOW - 1,
      resetInSeconds: Math.ceil(WINDOW_MS / 1000),
    };
  }

  if (entry.count >= MAX_SCANS_PER_WINDOW) {
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    remaining: MAX_SCANS_PER_WINDOW - entry.count,
    resetInSeconds: Math.ceil((entry.resetAt - now) / 1000),
  };
}

/**
 * Safely extracts client IP address, prioritizing trusted edge headers
 * before falling back to X-Forwarded-For or localhost.
 */
export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim()) return cfIp.trim();

  const realIp = req.headers.get('x-real-ip');
  if (realIp && realIp.trim()) return realIp.trim();

  const directIp = (req as unknown as { ip?: string }).ip;
  if (directIp && directIp.trim()) return directIp.trim();

  const xForwardedFor = req.headers.get('x-forwarded-for');
  if (xForwardedFor) {
    const clientCandidate = xForwardedFor.split(',')[0]?.trim();
    if (clientCandidate) return clientCandidate;
  }

  return '127.0.0.1';
}
