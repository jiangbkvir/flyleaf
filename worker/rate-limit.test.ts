import { describe, expect, it } from 'vitest'
import { sha256 } from './auth'
import { createRateLimiter } from './rate-limit'

interface StoredRateLimit {
  attempt_count: number
  reset_at: number
}

class MemoryD1 {
  rateLimits = new Map<string, StoredRateLimit>()
  cleanupCalls = 0
  missingUpsertResult = false
  failCleanup = false

  prepare(query: string) {
    return new MemoryStatement(this, query)
  }
}

class MemoryStatement {
  private values: unknown[] = []
  private readonly database: MemoryD1
  private readonly query: string

  constructor(database: MemoryD1, query: string) {
    this.database = database
    this.query = query.replace(/\s+/g, ' ').trim()
  }

  bind(...values: unknown[]) {
    this.values = values
    return this
  }

  async run() {
    if (this.query.startsWith('DELETE FROM rate_limits WHERE reset_at <=')) {
      if (this.database.failCleanup) throw new Error('D1 unavailable')
      this.database.cleanupCalls += 1
      const now = Number(this.values[0])
      for (const [keyHash, record] of this.database.rateLimits) {
        if (record.reset_at <= now) this.database.rateLimits.delete(keyHash)
      }
      return { success: true, meta: { changes: 1 }, results: [] }
    }
    throw new Error(`Unexpected query: ${this.query}`)
  }

  async first<T>() {
    if (!this.query.startsWith('INSERT INTO rate_limits')) {
      throw new Error(`Unexpected query: ${this.query}`)
    }
    if (this.database.missingUpsertResult) return null

    const keyHash = String(this.values[0])
    const resetAt = Number(this.values[1])
    const now = Number(this.values[2])
    const existing = this.database.rateLimits.get(keyHash)
    const expired = !existing || existing.reset_at <= now
    const attemptCount = expired ? 1 : existing.attempt_count + 1
    this.database.rateLimits.set(keyHash, {
      attempt_count: attemptCount,
      reset_at: expired ? resetAt : existing.reset_at,
    })
    return { attempt_count: attemptCount } as T
  }
}

function asDatabase(database: MemoryD1) {
  return database as unknown as D1Database
}

describe('D1 持久限流', () => {
  it('按哈希键进行窗口计数，限制后仅在窗口结束后重置', async () => {
    const database = new MemoryD1()
    const checkRateLimit = createRateLimiter()
    const key = 'login:203.0.113.9'
    const db = asDatabase(database)

    expect(await checkRateLimit(db, key, 2, 1_000, 1_000)).toBe(true)
    expect(await checkRateLimit(db, key, 2, 1_000, 1_000)).toBe(true)
    expect(await checkRateLimit(db, key, 2, 1_000, 1_000)).toBe(false)

    const expectedHash = await sha256(key)
    const stored = database.rateLimits.get(expectedHash)
    expect(stored).toEqual({ attempt_count: 3, reset_at: 2_000 })
    expect([...database.rateLimits.keys()]).not.toContain(key)
    expect(expectedHash).toMatch(/^[a-f0-9]{64}$/)

    expect(await checkRateLimit(db, key, 2, 1_000, 2_000)).toBe(true)
    expect(database.rateLimits.get(expectedHash)).toEqual({
      attempt_count: 1,
      reset_at: 3_000,
    })
  })

  it('按清理周期删除过期行且保留仍在窗口内的记录', async () => {
    const database = new MemoryD1()
    const checkRateLimit = createRateLimiter(1_000)
    database.rateLimits.set('expired', { attempt_count: 4, reset_at: 100 })
    database.rateLimits.set('active', { attempt_count: 2, reset_at: 5_000 })

    await checkRateLimit(asDatabase(database), 'login:first', 1, 1_000, 1_000)
    expect(database.cleanupCalls).toBe(1)
    expect(database.rateLimits.has('expired')).toBe(false)
    expect(database.rateLimits.has('active')).toBe(true)

    await checkRateLimit(asDatabase(database), 'login:second', 1, 1_000, 1_999)
    expect(database.cleanupCalls).toBe(1)

    database.rateLimits.set('expired-again', { attempt_count: 1, reset_at: 2_000 })
    await checkRateLimit(asDatabase(database), 'login:third', 1, 1_000, 2_000)
    expect(database.cleanupCalls).toBe(2)
    expect(database.rateLimits.has('expired-again')).toBe(false)
  })

  it('数据库未返回计数时抛错而不是放行', async () => {
    const database = new MemoryD1()
    database.missingUpsertResult = true
    const checkRateLimit = createRateLimiter()

    await expect(
      checkRateLimit(asDatabase(database), 'register:unknown', 5, 1_000, 1_000),
    ).rejects.toThrow('did not return a valid count')
  })

  it('清理失败时抛错而不是继续放行', async () => {
    const database = new MemoryD1()
    database.failCleanup = true
    const checkRateLimit = createRateLimiter()

    await expect(
      checkRateLimit(asDatabase(database), 'register:unknown', 5, 1_000, 1_000),
    ).rejects.toThrow('D1 unavailable')
  })
})
