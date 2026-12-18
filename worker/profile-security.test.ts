import { describe, expect, it } from 'vitest'
import { sha256 } from './auth'
import app from './index'

const SITE_ORIGIN = 'https://nav.diaomao.icu'
const SESSION_TOKEN = 'a'.repeat(64)

interface StoredSession {
  user_id: string
  expires_at: number
}

interface StoredProfile {
  user_id: string
  slug: string
  is_public: number
  version: number
  data: string
  updated_at: number
}

class ProfileD1 {
  readonly user = {
    id: 'user-1',
    email: 'user@example.com',
    display_name: 'Test user',
    password_hash: 'unused',
    created_at: 1,
  }
  readonly sessions = new Map<string, StoredSession>()
  profile: StoredProfile | null
  raceProfile: StoredProfile | null = null

  constructor(profile: StoredProfile | null = null) {
    this.profile = profile
  }

  prepare(query: string) {
    return new ProfileStatement(this, query)
  }
}

class ProfileStatement {
  private values: unknown[] = []
  private readonly database: ProfileD1
  private readonly query: string

  constructor(database: ProfileD1, query: string) {
    this.database = database
    this.query = query.replace(/\s+/g, ' ').trim()
  }

  bind(...values: unknown[]) {
    this.values = values
    return this
  }

  async first<T>() {
    if (this.query.includes('JOIN users u')) {
      const session = this.database.sessions.get(String(this.values[0]))
      if (!session || session.expires_at <= Number(this.values[1])) return null
      return this.database.user as T
    }
    if (this.query.startsWith('SELECT * FROM profiles')) {
      return this.database.profile as T | null
    }
    if (this.query.startsWith('SELECT user_id FROM profiles')) return null
    return null
  }

  async run() {
    if (
      this.query.startsWith('INSERT INTO profiles') ||
      this.query.startsWith('UPDATE profiles SET data =')
    ) {
      this.database.profile = this.database.raceProfile
      return { success: true, meta: { changes: 0 }, results: [] }
    }
    throw new Error(`Unexpected query: ${this.query}`)
  }
}

async function makeEnvironment(profile: StoredProfile | null = null) {
  const database = new ProfileD1(profile)
  database.sessions.set(await sha256(SESSION_TOKEN), {
    user_id: database.user.id,
    expires_at: Date.now() + 60_000,
  })
  return {
    database,
    env: {
      DB: database as unknown as D1Database,
      ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
      MEDIA: {},
    },
  }
}

function profilePayload(content?: string) {
  return {
    settings: { schemaVersion: 1 },
    sites: { schemaVersion: 1, categories: [] },
    engines: [],
    ...(content === undefined
      ? {}
      : {
          board: {
            schemaVersion: 1,
            memos: [{ id: 'memo-1', content }],
            todos: [],
          },
        }),
  }
}

function profileRow(version: number, data = profilePayload()) {
  return {
    user_id: 'user-1',
    slug: 'user-one',
    is_public: 0,
    version,
    data: JSON.stringify(data),
    updated_at: version,
  }
}

async function putProfile(env: object, data: unknown, version = 0) {
  return app.request(
    `${SITE_ORIGIN}/api/me/profile`,
    {
      method: 'PUT',
      headers: {
        cookie: `flyleaf_session=${SESSION_TOKEN}`,
        'content-type': 'application/json',
        origin: SITE_ORIGIN,
      },
      body: JSON.stringify({ data, version }),
    },
    env,
  )
}

describe('云端主页写入安全边界', () => {
  it('版本更新受 D1 compare-and-swap 约束并返回最新冲突数据', async () => {
    const { database, env } = await makeEnvironment(profileRow(1))
    database.raceProfile = profileRow(2)

    const response = await putProfile(env, profilePayload(), 1)

    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      code: 'version_conflict',
      profile: { meta: { version: 2 } },
    })
  })

  it('创建时遇到并发插入会返回已存在的版本冲突', async () => {
    const { database, env } = await makeEnvironment()
    database.raceProfile = profileRow(1)

    const response = await putProfile(env, profilePayload(), 0)

    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      code: 'version_conflict',
      profile: { meta: { version: 1 } },
    })
  })

  it('按 UTF-8 字节限制个人主页的 2 MB 数据', async () => {
    const { database, env } = await makeEnvironment()
    const response = await putProfile(env, profilePayload('中'.repeat(700_000)))

    expect(response.status).toBe(413)
    expect(database.profile).toBeNull()
  })
})
