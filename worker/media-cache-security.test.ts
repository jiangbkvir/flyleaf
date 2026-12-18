import { describe, expect, it } from 'vitest'
import { sha256 } from './auth'
import app from './index'

const EXTENSION_ID = 'a'.repeat(32)
const EXTENSION_ORIGIN = `chrome-extension://${EXTENSION_ID}`
const SITE_ORIGIN = 'https://nav.diaomao.icu'
const TOKEN = 'b'.repeat(64)
const PNG_SIGNATURE = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])

class MediaDatabase {
  mediaPublic = false
  sessions = new Map<string, { user_id: string; expires_at: number }>()
  uploaded: Array<{ key: string; cacheControl?: string }> = []
  inserted: unknown[][] = []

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

  async run() {
    if (this.query.startsWith('INSERT INTO media')) {
      this.database.inserted.push(this.values)
      return { success: true, meta: { changes: 1 }, results: [] }
    }
    throw new Error(`Unexpected query: ${this.query}`)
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
    put: async (
      key: string,
      _value: ReadableStream,
      options?: R2PutOptions,
    ) => {
      const metadata = options?.httpMetadata
      database.uploaded.push({
        key: String(key),
        cacheControl: metadata instanceof Headers
          ? metadata.get('cache-control') ?? undefined
          : metadata?.cacheControl,
      })
    },
  }
  const env = {
    DB: database as unknown as D1Database,
    MEDIA: media as unknown as R2Bucket,
    ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
    CHROME_EXTENSION_ID: EXTENSION_ID,
  }
  return env
}

function expectMediaSecurityHeaders(response: Response) {
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(response.headers.get('x-content-type-options')).toBe('nosniff')
  expect(response.headers.get('content-security-policy')).toContain(
    "default-src 'none'",
  )
  expect(response.headers.get('permissions-policy')).toContain('camera=()')
  expect(response.headers.get('referrer-policy')).toBe('no-referrer')
  expect(response.headers.get('vary')).toContain('Origin')
  expect(response.headers.get('vary')).toContain('Cookie')
  expect(response.headers.get('vary')).toContain('Authorization')
  expect(response.headers.get('accept-ranges')).toBe('bytes')
}

function uploadMedia(
  env: object,
  content: Uint8Array,
  type: string,
  filename: string,
) {
  const boundary = '----flyleaf-media-test'
  const encoder = new TextEncoder()
  const prefix = encoder.encode(
    `--${boundary}\r\n` +
    'Content-Disposition: form-data; name="id"\r\n\r\n' +
    'uploaded_png\r\n' +
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
    `Content-Type: ${type}\r\n\r\n`,
  )
  const suffix = encoder.encode(`\r\n--${boundary}--\r\n`)
  const body = new Uint8Array(prefix.length + content.length + suffix.length)
  body.set(prefix)
  body.set(content, prefix.length)
  body.set(suffix, prefix.length + content.length)

  return app.request(
    `${SITE_ORIGIN}/api/me/media`,
    {
      method: 'POST',
      headers: {
        cookie: `flyleaf_session=${TOKEN}`,
        'content-type': `multipart/form-data; boundary=${boundary}`,
        origin: SITE_ORIGIN,
      },
      body,
    },
    env,
  )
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
    expect(response.headers.get('content-type')).toBe('image/png')
    expectMediaSecurityHeaders(response)
  })

  it('公开媒体同样禁止共享缓存，避免权限变化后残留', async () => {
    const env = await makeEnvironment(true)
    const response = await app.request(`${SITE_ORIGIN}/api/media/media_id`, {
      headers: { origin: EXTENSION_ORIGIN },
    }, env)

    expect(response.status).toBe(200)
    expectMediaSecurityHeaders(response)
  })

  it.each([
    ['image/svg+xml', new TextEncoder().encode('<svg><script>alert(1)</script></svg>')],
    ['image/png', new TextEncoder().encode('<html><script>alert(1)</script></html>')],
  ])('拒绝伪装成 %s 的上传内容', async (type, content) => {
    const env = await makeEnvironment(false)
    const response = await uploadMedia(
      env,
      content,
      type,
      'upload.bin',
    )
    const database = env.DB as unknown as MediaDatabase

    expect(response.status).toBe(415)
    expect(database.uploaded).toHaveLength(0)
    expect(database.inserted).toHaveLength(0)
  })

  it('合法 PNG 使用固定扩展名写入 R2，并禁用对象缓存', async () => {
    const env = await makeEnvironment(false)
    const response = await uploadMedia(
      env,
      PNG_SIGNATURE,
      'image/png',
      'wallpaper.png',
    )
    const database = env.DB as unknown as MediaDatabase

    expect(response.status).toBe(201)
    expect(database.uploaded).toEqual([{
      key: ['media', 'user-1', 'uploaded_png.png'].join('/'),
      cacheControl: 'no-store',
    }])
    expect(database.inserted).toHaveLength(1)
    expect(database.inserted[0]?.slice(0, 6)).toEqual([
      'uploaded_png',
      'user-1',
      'wallpaper.png',
      'image/png',
      PNG_SIGNATURE.byteLength,
      ['media', 'user-1', 'uploaded_png.png'].join('/'),
    ])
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
