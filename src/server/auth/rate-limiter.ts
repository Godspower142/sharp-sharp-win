import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  locked: boolean;
  retryAfterSeconds: number;
}

// In-memory fallback state for testing, local offline dev, or Postgres RPC fallback
interface MemoryRateLimitRecord {
  count: number;
  windowStart: number;
  lockedUntil: number | null;
  lockCount: number;
}

const memoryStore = new Map<string, MemoryRateLimitRecord>();

/**
 * Resets memory store (used by tests).
 */
export function resetMemoryRateLimits(): void {
  memoryStore.clear();
}

/**
 * Checks in-memory rate limit adhering to the exact same logic as Postgres function.
 */
function checkMemoryRateLimit(
  key: string,
  max: number,
  windowSeconds: number,
  lockSeconds = 0
): RateLimitCheckResult {
  const now = Date.now();
  let record = memoryStore.get(key);

  if (!record) {
    record = {
      count: 1,
      windowStart: now,
      lockedUntil: null,
      lockCount: 0,
    };
    memoryStore.set(key, record);
    return {
      allowed: true,
      remaining: max - 1,
      locked: false,
      retryAfterSeconds: 0,
    };
  }

  // Check if locked
  if (record.lockedUntil && record.lockedUntil > now) {
    const retryAfter = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      allowed: false,
      remaining: 0,
      locked: true,
      retryAfterSeconds: retryAfter,
    };
  }

  // Check if window expired
  if (now - record.windowStart > windowSeconds * 1000) {
    record.count = 1;
    record.windowStart = now;
    record.lockedUntil = null;
    // Note: record.lockCount is preserved until clearRateLimit() is called
    return {
      allowed: true,
      remaining: max - 1,
      locked: false,
      retryAfterSeconds: 0,
    };
  }

  // Within window
  if (record.count < max) {
    record.count += 1;
    return {
      allowed: true,
      remaining: max - record.count,
      locked: false,
      retryAfterSeconds: 0,
    };
  }

  // Exceeded max
  let retryAfter = Math.ceil((record.windowStart + windowSeconds * 1000 - now) / 1000);
  let locked = false;

  if (lockSeconds > 0) {
    locked = true;
    const currentLockSeconds = lockSeconds * Math.pow(2, record.lockCount);
    record.lockedUntil = now + currentLockSeconds * 1000;
    record.lockCount += 1;
    retryAfter = currentLockSeconds;
  }

  return {
    allowed: false,
    remaining: 0,
    locked,
    retryAfterSeconds: Math.max(1, retryAfter),
  };
}

/**
 * Executes atomic rate limit check using Supabase Postgres check_rate_limit RPC.
 * Falls back to in-memory store if DB is unreachable or during unit tests.
 */
export async function checkRateLimit(
  key: string,
  max: number,
  windowSeconds: number,
  lockSeconds = 0
): Promise<RateLimitCheckResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isMock = !supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('mock');

  if (isMock) {
    return checkMemoryRateLimit(key, max, windowSeconds, lockSeconds);
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc('check_rate_limit', {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSeconds,
      p_lock_seconds: lockSeconds,
    });

    if (error || !data) {
      // Fallback to memory on RPC failure so app stays functional
      return checkMemoryRateLimit(key, max, windowSeconds, lockSeconds);
    }

    return {
      allowed: Boolean(data.allowed),
      remaining: Number(data.remaining ?? 0),
      locked: Boolean(data.locked),
      retryAfterSeconds: Number(data.retry_after_seconds ?? 0),
    };
  } catch {
    return checkMemoryRateLimit(key, max, windowSeconds, lockSeconds);
  }
}

/**
 * Resets / clears a rate limit key on successful action.
 */
export async function clearRateLimit(key: string): Promise<void> {
  memoryStore.delete(key);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('mock')) {
    return;
  }

  try {
    const admin = createAdminClient();
    await admin.from('rate_limits').delete().eq('key', key);
  } catch {
    // Ignore cleanup failure
  }
}
