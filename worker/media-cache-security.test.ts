import { describe, expect, it } from 'vitest'
import { sha256 } from './auth'
import app from './index'

const EXTENSION_ID = 'a'.repeat(32)
const EXTENSION_ORIGIN = `chrome-extension://${EXTENSION_ID}`
const SITE_ORIGIN = 'https://nav.diaomao.icu'
const TOKEN = 'b'.repeat(64)

class MediaDatabase {
  mediaPublic = false
  sessions = new Map<string, { user_id: string; expires_at: number }>()

  prepare(query: string) {
    return new MediaStatement(this, query)
  }
}

class MediaStatement {
  private values: unknown[] = []
  private readonly database: MediaDatabase
  private readonly query: string

  constructor(
    database: MediaDatabase,
    query: string,
  ) {
    this.database = database
    this.query = query
  }

  bind(...values: unknown[]) {
    this.values = values
    return this
  }

  async first<T>() {
    if (this.query.includes('SELECT m.*, p.is_public')) {
      return {
        id: 'media_id',
        user_id: 'user-1',
        name: 'wallpaper.png',
        type: 'image/png',
        size: 3,
        r2_key: 'media/user-1/media_id.png',
        created_at: 1,
        is_public: this.database.mediaPublic ? 1 : null,
      } as T
    }
    if (this.query.includes('JOIN users u')) {
      const session = this.database.sessions.get(String(this.values[0]))
      if (!session || session.expires_at <= Number(this.values[1])) return null
      return {
        id: session.user_id,
        email: 'user@example.com',
        display_name: 'Test user',
        password_hash: 'unused',
        created_at: 1,
      } as T
    }
    return null
  }
}

async function makeEnvironment(isPublic: boolean) {
  const database = new MediaDatabase()
  database.mediaPublic = isPublic
  database.sessions.set(await sha256(TOKEN), {
    user_id: 'user-1',
    expires_at: Date.now() + 60_000,
  })
  const media = {
    get: async () => ({
      writeHttpMetadata: (headers: Headers) => headers.set('content-type', 'image/png'),
      httpEtag: 'etag',
      size: 3,
      body: new Response('png').body,
      range: null,
    }),
  }
  const env = {
    DB: database as unknown as D1Database,
    MEDIA: media as unknown as R2Bucket,
    ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
    CHROME_EXTENSION_ID: EXTENSION_ID,
  }
  return env
}

describe('媒体响应缓存边界', () => {
  it('私有媒体响应禁止进入浏览器 HTTP 缓存', async () => {
    const env = await makeEnvironment(false)
    const response = await app.request(`${SITE_ORIGIN}/api/media/media_id`, {
      headers: {
        authorization: `Bearer ${TOKEN}`,
        origin: EXTENSION_ORIGIN,
      },
    }, env)

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('公开媒体保留长期公共缓存', async () => {
    const env = await makeEnvironment(true)
    const response = await app.request(`${SITE_ORIGIN}/api/media/media_id`, {
      headers: { origin: EXTENSION_ORIGIN },
    }, env)

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
  })

  it('其他账户的 Bearer 令牌不能读取私有媒体', async () => {
    const env = await makeEnvironment(false)
    const otherToken = 'c'.repeat(64)
    ;(env.DB as unknown as MediaDatabase).sessions.set(await sha256(otherToken), {
      user_id: 'user-2',
      expires_at: Date.now() + 60_000,
    })

    const response = await app.request(`${SITE_ORIGIN}/api/media/media_id`, {
      headers: {
        authorization: `Bearer ${otherToken}`,
        origin: EXTENSION_ORIGIN,
      },
    }, env)

    expect(response.status).toBe(404)
  })
})
