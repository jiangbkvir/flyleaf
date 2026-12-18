import { describe, expect, it } from 'vitest'
import { pkceS256, sha256 } from './auth'
import app from './index'

const EXTENSION_ID = 'a'.repeat(32)
const EXTENSION_ORIGIN = `chrome-extension://${EXTENSION_ID}`
const REDIRECT_URI = `https://${EXTENSION_ID}.chromiumapp.org/`
const SITE_ORIGIN = 'https://nav.diaomao.icu'
const CODE_VERIFIER = 'z'.repeat(43)
const STATE = '0123456789abcdef0123456789abcdef'

interface StoredSession {
  user_id: string
  expires_at: number
}

interface StoredCode {
  code_hash: string
  user_id: string
  code_challenge: string
  redirect_uri: string
  state: string
  expires_at: number
}

interface StoredRateLimit {
  attempt_count: number
  reset_at: number
}

class MemoryD1 {
  users = new Map<string, Record<string, unknown>>()
  sessions = new Map<string, StoredSession>()
  codes = new Map<string, StoredCode>()
  rateLimits = new Map<string, StoredRateLimit>()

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
    this.query = query
  }

  bind(...values: unknown[]) {
    this.values = values
    return this
  }

  async run() {
    const query = this.query.replace(/\s+/g, ' ').trim()
    if (query.startsWith('DELETE FROM sessions WHERE expires_at <=')) {
      const now = Number(this.values[0])
      for (const [id, session] of this.database.sessions) {
        if (session.expires_at <= now) this.database.sessions.delete(id)
      }
    } else if (query.startsWith('INSERT INTO sessions')) {
      this.database.sessions.set(String(this.values[0]), {
        user_id: String(this.values[1]),
        expires_at: Number(this.values[3]),
      })
    } else if (query.startsWith('DELETE FROM sessions WHERE id =')) {
      this.database.sessions.delete(String(this.values[0]))
    } else if (query.startsWith('DELETE FROM extension_auth_codes WHERE expires_at <=')) {
      const now = Number(this.values[0])
      for (const [hash, code] of this.database.codes) {
        if (code.expires_at <= now) this.database.codes.delete(hash)
      }
    } else if (query.startsWith('INSERT INTO extension_auth_codes')) {
      this.database.codes.set(String(this.values[0]), {
        code_hash: String(this.values[0]),
        user_id: String(this.values[1]),
        code_challenge: String(this.values[2]),
        redirect_uri: String(this.values[3]),
        state: String(this.values[4]),
        expires_at: Number(this.values[6]),
      })
    } else if (query.startsWith('DELETE FROM rate_limits WHERE reset_at <=')) {
      const now = Number(this.values[0])
      for (const [keyHash, record] of this.database.rateLimits) {
        if (record.reset_at <= now) this.database.rateLimits.delete(keyHash)
      }
    }
    return { success: true, meta: { changes: 1 }, results: [] }
  }

  async first<T>() {
    const query = this.query.replace(/\s+/g, ' ').trim()
    if (query.startsWith('DELETE FROM extension_auth_codes')) {
      const hash = String(this.values[0])
      const code = this.database.codes.get(hash)
      if (!code || code.expires_at <= Number(this.values[1])) return null
      this.database.codes.delete(hash)
      return { user_id: code.user_id, code_challenge: code.code_challenge } as T
    }
    if (query.includes('JOIN users u')) {
      const session = this.database.sessions.get(String(this.values[0]))
      if (!session || session.expires_at <= Number(this.values[1])) return null
      return (this.database.users.get(session.user_id) ?? null) as T | null
    }
    if (query.startsWith('SELECT * FROM users WHERE id =')) {
      return (this.database.users.get(String(this.values[0])) ?? null) as T | null
    }
    if (query.startsWith('INSERT INTO rate_limits')) {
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
    return null
  }

  async all<T>() {
    return { results: [] as T[] }
  }
}

function makeEnvironment(database = new MemoryD1(), extensionId: string | undefined = EXTENSION_ID) {
  const user = {
    id: 'user-1',
    email: 'user@example.com',
    display_name: 'Test user',
    password_hash: 'unused',
    created_at: 1,
  }
  database.users.set(user.id, user)
  return {
    database,
    user,
    env: {
      DB: database as unknown as D1Database,
      CHROME_EXTENSION_ID: extensionId,
      ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
      MEDIA: {},
    },
  }
}

async function seedCookieSession(database: MemoryD1) {
  const token = 'site-cookie-session'
  database.sessions.set(await sha256(token), {
    user_id: 'user-1',
    expires_at: Date.now() + 60_000,
  })
  return token
}

async function authorize(
  cookie: string,
  env: object,
  overrides: { origin?: string; redirectUri?: string } = {},
) {
  const response = await app.request(
    `${SITE_ORIGIN}/api/auth/extension/authorize`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: overrides.origin ?? SITE_ORIGIN,
        cookie: `flyleaf_session=${cookie}`,
      },
      body: JSON.stringify({
        redirectUri: overrides.redirectUri ?? REDIRECT_URI,
        state: STATE,
        codeChallenge: await pkceS256(CODE_VERIFIER),
      }),
    },
    env,
  )
  return response
}

async function exchange(code: string, env: object, origin = EXTENSION_ORIGIN, verifier = CODE_VERIFIER) {
  return app.request(
    `${SITE_ORIGIN}/api/auth/extension/token`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin,
      },
      body: JSON.stringify({ code, codeVerifier: verifier }),
    },
    env,
  )
}

describe('扩展账户授权', () => {
  it('以网站 Cookie 登录后发放 PKCE 授权码，并只能兑换一次', async () => {
    const { database, env } = makeEnvironment()
    const cookie = await seedCookieSession(database)
    const authorization = await authorize(cookie, env)

    expect(authorization.status).toBe(200)
    const authorizationBody = (await authorization.json()) as { redirectUrl: string }
    const callback = new URL(authorizationBody.redirectUrl)
    expect(callback.origin).toBe(new URL(REDIRECT_URI).origin)
    expect(callback.searchParams.get('state')).toBe(STATE)
    const code = callback.searchParams.get('code')
    expect(code).toMatch(/^[a-f0-9]{64}$/)

    const tokenResponse = await exchange(code!, env)
    expect(tokenResponse.status).toBe(200)
    expect(tokenResponse.headers.get('access-control-allow-origin')).toBe(EXTENSION_ORIGIN)
    const tokenBody = (await tokenResponse.json()) as {
      accessToken: string
      expiresAt: number
      user: { id: string; email: string }
    }
    expect(tokenBody.accessToken).toMatch(/^[a-f0-9]{64}$/)
    expect(tokenBody.expiresAt).toBeGreaterThan(Date.now())
    expect(tokenBody.user).toMatchObject({ id: 'user-1', email: 'user@example.com' })

    const replay = await exchange(code!, env)
    expect(replay.status).toBe(400)
  })

  it('拒绝错误 PKCE verifier 并消耗授权码', async () => {
    const { database, env } = makeEnvironment()
    const cookie = await seedCookieSession(database)
    const authorization = await authorize(cookie, env)
    const body = (await authorization.json()) as { redirectUrl: string }
    const code = new URL(body.redirectUrl).searchParams.get('code')!

    const wrongProof = await exchange(code, env, EXTENSION_ORIGIN, 'x'.repeat(43))
    expect(wrongProof.status).toBe(400)
    expect(await wrongProof.json()).toMatchObject({ code: 'invalid_authorization_code' })
    expect((await exchange(code, env)).status).toBe(400)
  })

  it('拒绝过期授权码', async () => {
    const { database, env } = makeEnvironment()
    const code = 'c'.repeat(64)
    const codeHash = await sha256(code)
    database.codes.set(codeHash, {
      code_hash: codeHash,
      user_id: 'user-1',
      code_challenge: await pkceS256(CODE_VERIFIER),
      redirect_uri: REDIRECT_URI,
      state: STATE,
      expires_at: Date.now() - 1,
    })

    const response = await exchange(code, env)
    expect(response.status).toBe(400)
  })

  it('拒绝未配置或错误扩展 ID 的授权来源', async () => {
    const unconfigured = makeEnvironment(new MemoryD1(), '')
    const cookie = await seedCookieSession(unconfigured.database)
    const authorizeResponse = await authorize(cookie, unconfigured.env)
    expect(authorizeResponse.status).toBe(503)

    const wrongOrigin = await exchange('d'.repeat(64), unconfigured.env, EXTENSION_ORIGIN)
    expect(wrongOrigin.status).toBe(403)
    expect(wrongOrigin.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('拒绝协议不同但主机相同的伪造写入来源', async () => {
    const { database, env } = makeEnvironment()
    const cookie = await seedCookieSession(database)

    const response = await authorize(cookie, env, {
      origin: 'http://nav.diaomao.icu',
    })
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ code: 'origin_mismatch' })
  })

  it('拒绝带子路径的扩展回调地址', async () => {
    const { database, env } = makeEnvironment()
    const cookie = await seedCookieSession(database)

    const response = await authorize(cookie, env, { redirectUri: `${REDIRECT_URI}callback` })
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'invalid_redirect_uri' })
  })

  it('允许 Cookie 网站会话，且 Bearer 令牌可撤销', async () => {
    const { database, env } = makeEnvironment()
    const cookie = await seedCookieSession(database)
    const siteSession = await app.request(`${SITE_ORIGIN}/api/auth/session`, {
      headers: { cookie: `flyleaf_session=${cookie}`, origin: SITE_ORIGIN },
    }, env)
    expect(siteSession.status).toBe(200)
    expect(await siteSession.json()).toMatchObject({ user: { id: 'user-1' } })

    const authorization = await authorize(cookie, env)
    const body = (await authorization.json()) as { redirectUrl: string }
    const code = new URL(body.redirectUrl).searchParams.get('code')!
    const tokenResponse = await exchange(code, env)
    const { accessToken } = (await tokenResponse.json()) as { accessToken: string }
    const bearerHeaders = {
      authorization: `Bearer ${accessToken}`,
      origin: EXTENSION_ORIGIN,
    }

    const profile = await app.request(`${SITE_ORIGIN}/api/me/profile`, {
      headers: bearerHeaders,
    }, env)
    expect(profile.status).toBe(200)

    const revoke = await app.request(`${SITE_ORIGIN}/api/auth/extension/revoke`, {
      method: 'POST',
      headers: bearerHeaders,
    }, env)
    expect(revoke.status).toBe(200)
    expect(await revoke.json()).toEqual({ ok: true })

    const afterRevoke = await app.request(`${SITE_ORIGIN}/api/me/profile`, {
      headers: bearerHeaders,
    }, env)
    expect(afterRevoke.status).toBe(401)
  })

  it('只响应配置的扩展 CORS 来源', async () => {
    const { env } = makeEnvironment()
    const response = await app.request(`${SITE_ORIGIN}/api/me/profile`, {
      method: 'OPTIONS',
      headers: {
        origin: `chrome-extension://${'b'.repeat(32)}`,
        'access-control-request-method': 'POST',
      },
    }, env)
    expect(response.status).toBe(403)
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
  })
})
