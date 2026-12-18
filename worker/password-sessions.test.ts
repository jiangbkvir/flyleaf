import { Hono } from 'hono'
import { describe, expect, it } from 'vitest'
import { changePassword, sha256, verifyPassword } from './auth'
import type { Env, UserRow } from './types'

const BEARER_TOKEN = 'c'.repeat(64)

interface StoredSession {
  id: string
  user_id: string
}

class PasswordD1 {
  passwordHash = 'previous-hash'
  sessions = new Map<string, StoredSession>()
  authorizationCodes = new Set(['user-1'])

  prepare(query: string) {
    return new PasswordStatement(this, query)
  }

  async batch(statements: D1PreparedStatement[]) {
    const update = statements[0] as unknown as PasswordStatement
    const deleteSessions = statements[1] as unknown as PasswordStatement
    const [nextHash, userId, currentHash] = update.values
    const changed = userId === 'user-1' && currentHash === this.passwordHash
    if (changed) {
      this.passwordHash = String(nextHash)
      const currentSessionHash = String(deleteSessions.values[1])
      for (const [id, session] of this.sessions) {
        if (session.user_id === 'user-1' && id !== currentSessionHash) {
          this.sessions.delete(id)
        }
      }
      this.authorizationCodes.delete('user-1')
    }
    return [
      { success: true, meta: { changes: changed ? 1 : 0 }, results: [] },
      { success: true, meta: { changes: this.sessions.size }, results: [] },
      { success: true, meta: { changes: 1 }, results: [] },
    ]
  }
}

class PasswordStatement {
  values: unknown[] = []
  readonly query: string

  constructor(_database: PasswordD1, query: string) {
    this.query = query
  }

  bind(...values: unknown[]) {
    this.values = values
    return this
  }
}

async function changePasswordAsSession(token: string, bearer: boolean) {
  const database = new PasswordD1()
  const currentHash = await sha256(token)
  const otherCookieHash = await sha256('other-cookie')
  const bearerHash = await sha256('other-bearer')
  database.sessions.set(currentHash, { id: currentHash, user_id: 'user-1' })
  database.sessions.set(otherCookieHash, { id: otherCookieHash, user_id: 'user-1' })
  database.sessions.set(bearerHash, { id: bearerHash, user_id: 'user-1' })
  const user: UserRow = {
    id: 'user-1',
    email: 'user@example.com',
    display_name: 'Test user',
    password_hash: database.passwordHash,
    created_at: 1,
  }
  const app = new Hono<{ Bindings: Env }>()
  app.post('/', async (c) => {
    const changed = await changePassword(c, user, 'new-password')
    return c.json({ changed })
  })
  const authorization = bearer ? `Bearer ${token}` : undefined
  const response = await app.request(
    '/',
    {
      method: 'POST',
      headers: {
        ...(authorization ? { authorization } : { cookie: `flyleaf_session=${token}` }),
      },
    },
    { DB: database as unknown as D1Database } as Env,
  )
  return { database, response, currentHash }
}

describe('改密会话撤销', () => {
  it.each([
    ['Cookie', 'current-cookie', false],
    ['Bearer', BEARER_TOKEN, true],
  ])('保留当前 %s 会话并撤销其他令牌', async (_kind, token, bearer) => {
    const { database, response, currentHash } = await changePasswordAsSession(
      token,
      bearer,
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ changed: true })
    expect([...database.sessions.keys()]).toEqual([currentHash])
    expect(database.authorizationCodes.size).toBe(0)
    expect(await verifyPassword('new-password', database.passwordHash)).toBe(true)
  })
})
