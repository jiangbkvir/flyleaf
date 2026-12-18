import { sha256 } from './auth'

const DEFAULT_CLEANUP_INTERVAL_MS = 5 * 60_000

const UPSERT_RATE_LIMIT = `
  INSERT INTO rate_limits (key_hash, attempt_count, reset_at)
  VALUES (?, 1, ?)
  ON CONFLICT(key_hash) DO UPDATE SET
    attempt_count = CASE
      WHEN rate_limits.reset_at <= ? THEN 1
      ELSE rate_limits.attempt_count + 1
    END,
    reset_at = CASE
      WHEN rate_limits.reset_at <= ? THEN excluded.reset_at
      ELSE rate_limits.reset_at
    END
  RETURNING attempt_count
`

interface RateLimitRow {
  attempt_count: number
}

export function createRateLimiter(
  cleanupIntervalMs = DEFAULT_CLEANUP_INTERVAL_MS,
) {
  if (!Number.isFinite(cleanupIntervalMs) || cleanupIntervalMs <= 0) {
    throw new Error('Rate limit cleanup interval must be positive')
  }

  let nextCleanupAt = 0

  return async function checkRateLimit(
    db: D1Database,
    key: string,
    limit: number,
    windowMs: number,
    now = Date.now(),
  ) {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new Error('Rate limit must be a positive integer')
    }
    if (!Number.isFinite(windowMs) || windowMs <= 0) {
      throw new Error('Rate limit window must be positive')
    }

    if (now >= nextCleanupAt) {
      nextCleanupAt = now + cleanupIntervalMs
      await db
        .prepare('DELETE FROM rate_limits WHERE reset_at <= ?')
        .bind(now)
        .run()
    }

    const row = await db
      .prepare(UPSERT_RATE_LIMIT)
      .bind(await sha256(key), now + windowMs, now, now)
      .first<RateLimitRow>()
    if (!row || !Number.isSafeInteger(row.attempt_count) || row.attempt_count < 1) {
      throw new Error('Rate limit check did not return a valid count')
    }
    return row.attempt_count <= limit
  }
}

export const checkRateLimit = createRateLimiter()
