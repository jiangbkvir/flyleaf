import { describe, expect, it } from 'vitest'
import type { AdminNoteStyle } from '../src/types'
import { publicUser, sha256 } from './auth'
import app from './index'
import type { AdminNoteRow, UserRow } from './types'

const SITE_ORIGIN = 'https://nav.diaomao.icu'
const ADMIN_COOKIE = 'admin-cookie-token'
const MEMBER_COOKIE = 'member-cookie-token'
const ADMIN_NOTE_MUTATION_WITH_TRIGGER_CHANGES = 2

interface StoredSession {
  user_id: string
  expires_at: number
}

interface StoredRateLimit {
  attempt_count: number
  reset_at: number
}

interface PublicNote {
  id: string
  title: string
  body: string
  version: number
  createdAt: number
  updatedAt: number
  style?: AdminNoteStyle
}

interface NoteResponse {
  note: PublicNote
  revision: number
}

interface ErrorResponse {
  error: string
  code: string
  note?: PublicNote
}

function mutation(changes: number) {
  return { success: true, meta: { changes }, results: [] as unknown[] }
}

class AdminNotesD1 {
  users = new Map<string, UserRow>()
  admins = new Set<string>()
  sessions = new Map<string, StoredSession>()
  notes = new Map<string, AdminNoteRow>()
  revision = 0
  adminNoteMutationChanges = ADMIN_NOTE_MUTATION_WITH_TRIGGER_CHANGES
  rateLimits = new Map<string, StoredRateLimit>()

  prepare(query: string) {
    return new AdminNotesStatement(this, query.replace(/\s+/g, ' ').trim())
  }
}

class AdminNotesStatement {
  private values: unknown[] = []
  private readonly database: AdminNotesD1
  private readonly query: string

  constructor(database: AdminNotesD1, query: string) {
    this.database = database
    this.query = query
  }

  bind(...values: unknown[]) {
    this.values = values
    return this
  }

  async run() {
    const query = this.query
    if (query.startsWith('DELETE FROM rate_limits WHERE reset_at <=')) {
      const now = Number(this.values[0])
      for (const [key, record] of this.database.rateLimits) {
        if (record.reset_at <= now) this.database.rateLimits.delete(key)
      }
      return mutation(0)
    }
    if (query.startsWith('DELETE FROM sessions WHERE expires_at <=')) {
      const now = Number(this.values[0])
      for (const [id, session] of this.database.sessions) {
        if (session.expires_at <= now) this.database.sessions.delete(id)
      }
      return mutation(0)
    }
    if (query.startsWith('INSERT INTO admin_notes')) {
      const note: AdminNoteRow = {
        id: String(this.values[0]),
        author_user_id: String(this.values[1]),
        title: String(this.values[2]),
        body: String(this.values[3]),
        version: Number(this.values[4]),
        created_at: Number(this.values[5]),
        updated_at: Number(this.values[6]),
        deleted_at: null,
        style:
          this.values[7] === null || this.values[7] === undefined
            ? null
            : String(this.values[7]),
      }
      this.database.notes.set(note.id, note)
      this.database.revision += 1
      return mutation(1)
    }
    if (query.startsWith('UPDATE admin_notes SET title =')) {
      const [title, body, style, now, id, version] = this.values
      const note = this.database.notes.get(String(id))
      if (!note || note.deleted_at !== null || note.version !== Number(version)) {
        return mutation(0)
      }
      note.title = String(title)
      note.body = String(body)
      note.style =
        style === null || style === undefined ? null : String(style)
      note.version += 1
      note.updated_at = Number(now)
      this.database.revision += 1
      return mutation(this.database.adminNoteMutationChanges)
    }
    if (query.startsWith('UPDATE admin_notes SET deleted_at =')) {
      const [now, updatedAt, id, version] = this.values
      const note = this.database.notes.get(String(id))
      if (!note || note.deleted_at !== null || note.version !== Number(version)) {
        return mutation(0)
      }
      note.deleted_at = Number(now)
      note.version += 1
      note.updated_at = Number(updatedAt)
      this.database.revision += 1
      return mutation(this.database.adminNoteMutationChanges)
    }
    if (query.startsWith('INSERT INTO sessions')) {
      this.database.sessions.set(String(this.values[0]), {
        user_id: String(this.values[1]),
        expires_at: Number(this.values[3]),
      })
      return mutation(1)
    }
    throw new Error(`Unexpected run query: ${query}`)
  }

  async first<T>() {
    const query = this.query
    if (query.startsWith('SELECT 1 AS found FROM admin_users WHERE user_id =')) {
      return (
        this.database.admins.has(String(this.values[0])) ? { found: 1 } : null
      ) as T | null
    }
    if (query.startsWith('SELECT revision FROM admin_notes_meta WHERE id = 1')) {
      return { revision: this.database.revision } as T
    }
    if (
      query.startsWith('SELECT * FROM admin_notes WHERE id =') &&
      query.includes('deleted_at IS NULL')
    ) {
      const note = this.database.notes.get(String(this.values[0]))
      return (note && note.deleted_at === null ? note : null) as T | null
    }
    if (query.includes('JOIN users u')) {
      const session = this.database.sessions.get(String(this.values[0]))
      if (!session || session.expires_at <= Number(this.values[1])) return null
      const user = this.database.users.get(session.user_id)
      if (!user) return null
      return {
        ...user,
        is_admin: this.database.admins.has(user.id) ? 1 : 0,
      } as T
    }
    if (query.startsWith('SELECT * FROM users WHERE id =')) {
      return (this.database.users.get(String(this.values[0])) ?? null) as T | null
    }
    if (query.startsWith('SELECT * FROM profiles WHERE user_id =')) return null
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
    throw new Error(`Unexpected first query: ${query}`)
  }

  async all<T>() {
    const query = this.query
    if (
      query.startsWith(
        'SELECT id, title, body, version, created_at, updated_at, style FROM admin_notes',
      )
    ) {
      const notes = [...this.database.notes.values()]
        .filter((note) => note.deleted_at === null)
        .sort(
          (left, right) =>
            right.updated_at - left.updated_at || left.id.localeCompare(right.id),
        )
        .map((note) => ({
          id: note.id,
          title: note.title,
          body: note.body,
          version: note.version,
          created_at: note.created_at,
          updated_at: note.updated_at,
          style: note.style ?? null,
        }))
      return { results: notes as T[] }
    }
    throw new Error(`Unexpected all query: ${query}`)
  }
}

function addUser(
  database: AdminNotesD1,
  input: {
    id: string
    email: string
    displayName: string
    admin?: boolean
  },
) {
  const user: UserRow = {
    id: input.id,
    email: input.email,
    display_name: input.displayName,
    password_hash: 'unused',
    created_at: 1,
  }
  database.users.set(user.id, user)
  if (input.admin) database.admins.add(user.id)
  return user
}

async function seedSession(database: AdminNotesD1, token: string, userId: string) {
  database.sessions.set(await sha256(token), {
    user_id: userId,
    expires_at: Date.now() + 60_000,
  })
}

async function makeEnvironment() {
  const database = new AdminNotesD1()
  const admin = addUser(database, {
    id: 'admin-1',
    email: 'admin@example.com',
    displayName: '管理员',
    admin: true,
  })
  addUser(database, {
    id: 'member-1',
    email: 'member@example.com',
    displayName: '普通用户',
  })
  await seedSession(database, ADMIN_COOKIE, admin.id)
  await seedSession(database, MEMBER_COOKIE, 'member-1')
  return {
    database,
    admin,
    env: {
      DB: database as unknown as D1Database,
      ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
      MEDIA: {},
    },
  }
}

interface RequestOptions extends RequestInit {
  cookie?: string
  origin?: string | null
}

async function request(env: object, path: string, options: RequestOptions = {}) {
  const { cookie, origin = SITE_ORIGIN, ...init } = options
  const headers = new Headers(init.headers)
  if (cookie) headers.set('cookie', `flyleaf_session=${cookie}`)
  if (origin) headers.set('origin', origin)
  return app.request(`${SITE_ORIGIN}${path}`, { ...init, headers }, env)
}

function writeJson(
  env: object,
  path: string,
  method: string,
  body: unknown,
  cookie?: string,
) {
  return request(env, path, {
    method,
    cookie,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function seedNote(
  database: AdminNotesD1,
  overrides: Partial<AdminNoteRow> = {},
) {
  const note: AdminNoteRow = {
    id: 'note_0000000000000001',
    author_user_id: 'admin-1',
    title: '标题',
    body: '正文',
    version: 1,
    created_at: 1,
    updated_at: 1,
    deleted_at: null,
    style: null,
    ...overrides,
  }
  database.notes.set(note.id, note)
  return note
}

describe('管理员笔记公开读取', () => {
  it('匿名读取可见笔记、过滤软删除并按更新时间倒序', async () => {
    const { database, env } = await makeEnvironment()
    database.revision = 7
    seedNote(database, {
      id: 'note_0000000000000002',
      title: '较早',
      updated_at: 100,
    })
    seedNote(database, {
      id: 'note_0000000000000003',
      title: '较新',
      updated_at: 300,
    })
    seedNote(database, {
      id: 'note_0000000000000004',
      title: '已删除',
      updated_at: 400,
      deleted_at: 500,
    })

    const response = await request(env, '/api/admin-notes', { origin: null })

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    const payload = (await response.json()) as {
      notes: PublicNote[]
      revision: number
    }
    expect(payload.revision).toBe(7)
    expect(payload.notes.map((note) => note.id)).toEqual([
      'note_0000000000000003',
      'note_0000000000000002',
    ])
    expect(payload.notes[0]).toEqual({
      id: 'note_0000000000000003',
      title: '较新',
      body: '正文',
      version: 1,
      createdAt: 1,
      updatedAt: 300,
    })
    for (const note of payload.notes) {
      expect(Object.keys(note).sort()).toEqual([
        'body',
        'createdAt',
        'id',
        'title',
        'updatedAt',
        'version',
      ])
    }
  })
})

describe('管理员笔记写入权限', () => {
  it.each([
    ['创建', 'POST', '/api/admin-notes', { title: '标题', body: '正文' }],
    [
      '更新',
      'PATCH',
      '/api/admin-notes/note_0000000000000001',
      { title: '标题', version: 1 },
    ],
    [
      '删除',
      'DELETE',
      '/api/admin-notes/note_0000000000000001?version=1',
      undefined,
    ],
  ])('未登录%s返回 401', async (_label, method, path, body) => {
    const { database, env } = await makeEnvironment()

    const response = await request(env, path, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })

    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({ code: 'unauthorized' })
    expect(database.notes.size).toBe(0)
  })

  it.each([
    ['创建', 'POST', '/api/admin-notes', { title: '标题', body: '正文' }],
    [
      '更新',
      'PATCH',
      '/api/admin-notes/note_0000000000000001',
      { title: '标题', version: 1 },
    ],
    [
      '删除',
      'DELETE',
      '/api/admin-notes/note_0000000000000001?version=1',
      undefined,
    ],
  ])('普通用户%s返回 403', async (_label, method, path, body) => {
    const { database, env } = await makeEnvironment()
    seedNote(database)

    const response = await writeJson(env, path, method, body, MEMBER_COOKIE)

    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ code: 'forbidden' })
    expect(database.notes.get('note_0000000000000001')).toMatchObject({
      title: '标题',
      version: 1,
      deleted_at: null,
    })
  })
})

describe('管理员笔记创建', () => {
  it('管理员创建笔记并递增 revision', async () => {
    const { database, admin, env } = await makeEnvironment()

    const response = await writeJson(
      env,
      '/api/admin-notes',
      'POST',
      { title: '  发布公告  ', body: '  正文内容  ' },
      ADMIN_COOKIE,
    )

    expect(response.status).toBe(201)
    const payload = (await response.json()) as NoteResponse
    expect(payload.note.id).toMatch(/^note_[a-f0-9]{16}$/)
    expect(payload.note).toMatchObject({
      title: '发布公告',
      body: '正文内容',
      version: 1,
    })
    expect(payload.note.createdAt).toBe(payload.note.updatedAt)
    expect(payload.revision).toBe(1)
    expect(Object.keys(payload.note).sort()).toEqual([
      'body',
      'createdAt',
      'id',
      'title',
      'updatedAt',
      'version',
    ])
    expect(database.notes.get(payload.note.id)).toMatchObject({
      author_user_id: admin.id,
      title: '发布公告',
      body: '正文内容',
      version: 1,
      deleted_at: null,
    })
    expect(database.revision).toBe(1)
  })

  it('新建、编辑与删除共用管理员账号限流', async () => {
    const { env } = await makeEnvironment()

    for (let index = 0; index < 30; index += 1) {
      const response = await writeJson(
        env,
        '/api/admin-notes',
        'POST',
        { title: `标题 ${index}`, body: '正文' },
        ADMIN_COOKIE,
      )
      expect(response.status).toBe(201)
    }

    const limited = await writeJson(
      env,
      '/api/admin-notes',
      'POST',
      { title: '超限', body: '正文' },
      ADMIN_COOKIE,
    )

    expect(limited.status).toBe(429)
    expect(await limited.json()).toMatchObject({ code: 'rate_limited' })

    const updateLimited = await writeJson(
      env,
      '/api/admin-notes/note_0000000000000001',
      'PATCH',
      { title: '超限更新', version: 1 },
      ADMIN_COOKIE,
    )
    expect(updateLimited.status).toBe(429)
    expect(await updateLimited.json()).toMatchObject({ code: 'rate_limited' })

    const deleteLimited = await request(
      env,
      '/api/admin-notes/note_0000000000000001?version=1',
      { method: 'DELETE', cookie: ADMIN_COOKIE },
    )
    expect(deleteLimited.status).toBe(429)
    expect(await deleteLimited.json()).toMatchObject({ code: 'rate_limited' })
  })
})

describe('管理员笔记更新', () => {
  it('管理员按版本更新笔记并递增版本与 revision', async () => {
    const { database, env } = await makeEnvironment()
    seedNote(database, {
      version: 2,
      title: '旧标题',
      body: '旧正文',
      updated_at: 10,
    })
    database.revision = 5

    const response = await writeJson(
      env,
      '/api/admin-notes/note_0000000000000001',
      'PATCH',
      { title: '  新标题  ', version: 2 },
      ADMIN_COOKIE,
    )

    expect(response.status).toBe(200)
    const payload = (await response.json()) as NoteResponse
    expect(payload.note).toMatchObject({
      id: 'note_0000000000000001',
      title: '新标题',
      body: '旧正文',
      version: 3,
    })
    expect(payload.revision).toBe(6)
    expect(database.notes.get('note_0000000000000001')).toMatchObject({
      title: '新标题',
      body: '旧正文',
      version: 3,
    })
    expect(database.notes.get('note_0000000000000001')?.updated_at).toBeGreaterThan(10)

    const bodyOnly = await writeJson(
      env,
      '/api/admin-notes/note_0000000000000001',
      'PATCH',
      { body: '  新正文  ', version: 3 },
      ADMIN_COOKIE,
    )
    expect(bodyOnly.status).toBe(200)
    expect(await bodyOnly.json()).toMatchObject({
      note: {
        title: '新标题',
        body: '新正文',
        version: 4,
      },
      revision: 7,
    })
  })

  it('版本不一致时返回冲突与最新笔记，且不覆盖数据', async () => {
    const { database, env } = await makeEnvironment()
    seedNote(database, {
      version: 2,
      title: '设备一标题',
      body: '设备一正文',
      updated_at: 20,
    })
    database.revision = 3

    const response = await writeJson(
      env,
      '/api/admin-notes/note_0000000000000001',
      'PATCH',
      { title: '设备二标题', version: 1 },
      ADMIN_COOKIE,
    )

    expect(response.status).toBe(409)
    const payload = (await response.json()) as ErrorResponse
    expect(payload).toMatchObject({
      code: 'version_conflict',
      note: {
        id: 'note_0000000000000001',
        title: '设备一标题',
        body: '设备一正文',
        version: 2,
      },
    })
    expect(database.notes.get('note_0000000000000001')).toMatchObject({
      title: '设备一标题',
      version: 2,
    })
    expect(database.revision).toBe(3)
  })

  it('更新不存在的笔记返回 404', async () => {
    const { env } = await makeEnvironment()

    const response = await writeJson(
      env,
      '/api/admin-notes/note_ffffffffffffffff',
      'PATCH',
      { title: '标题', version: 1 },
      ADMIN_COOKIE,
    )

    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ code: 'not_found' })
  })
})

describe('管理员笔记删除', () => {
  it('管理员软删除笔记并递增 revision，重复删除返回 404', async () => {
    const { database, env } = await makeEnvironment()
    seedNote(database, { version: 2, updated_at: 10 })
    database.revision = 3

    const response = await request(
      env,
      '/api/admin-notes/note_0000000000000001?version=2',
      { method: 'DELETE', cookie: ADMIN_COOKIE },
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, revision: 4 })
    const stored = database.notes.get('note_0000000000000001')
    expect(stored?.deleted_at).toBeTypeOf('number')
    expect(stored?.version).toBe(3)
    expect(stored?.updated_at).toBeGreaterThan(10)

    const list = await request(env, '/api/admin-notes', { origin: null })
    expect(await list.json()).toMatchObject({ notes: [], revision: 4 })

    const repeated = await request(
      env,
      '/api/admin-notes/note_0000000000000001?version=2',
      { method: 'DELETE', cookie: ADMIN_COOKIE },
    )
    expect(repeated.status).toBe(404)
    expect(await repeated.json()).toMatchObject({ code: 'not_found' })
  })

  it('删除版本不一致时返回冲突与最新笔记', async () => {
    const { database, env } = await makeEnvironment()
    seedNote(database, { version: 4, title: '保留标题' })

    const response = await request(
      env,
      '/api/admin-notes/note_0000000000000001?version=3',
      { method: 'DELETE', cookie: ADMIN_COOKIE },
    )

    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      code: 'version_conflict',
      note: { version: 4, title: '保留标题' },
    })
    expect(database.notes.get('note_0000000000000001')).toMatchObject({
      version: 4,
      deleted_at: null,
    })
  })
})

describe('管理员笔记样式', () => {
  it('公开读取会解析合法样式并忽略存储中的损坏样式', async () => {
    const { database, env } = await makeEnvironment()
    seedNote(database, {
      id: 'note_0000000000000001',
      updated_at: 20,
      style: JSON.stringify({
        color: '#9AD0FF',
        fontSize: 22,
        x: 0.25,
        y: 0.75,
        rotation: -2.5,
      }),
    })
    seedNote(database, {
      id: 'note_0000000000000002',
      updated_at: 10,
      style: '{broken',
    })

    const response = await request(env, '/api/admin-notes', { origin: null })

    expect(response.status).toBe(200)
    const payload = (await response.json()) as {
      notes: PublicNote[]
      revision: number
    }
    expect(payload.notes[0]?.style).toEqual({
      color: '#9ad0ff',
      fontSize: 22,
      x: 0.25,
      y: 0.75,
      rotation: -2.5,
    })
    expect(payload.notes[1]).not.toHaveProperty('style')
    expect(Object.keys(payload.notes[1] ?? {}).sort()).toEqual([
      'body',
      'createdAt',
      'id',
      'title',
      'updatedAt',
      'version',
    ])
  })

  it('管理员创建便利贴时保存归一化样式', async () => {
    const { database, env } = await makeEnvironment()

    const response = await writeJson(
      env,
      '/api/admin-notes',
      'POST',
      {
        title: '彩色便利贴',
        body: '正文',
        style: {
          color: '#9AD0FF',
          fontSize: 22,
          x: 0.25,
          y: 0.75,
          rotation: 2.5,
        },
      },
      ADMIN_COOKIE,
    )

    expect(response.status).toBe(201)
    const payload = (await response.json()) as NoteResponse
    expect(payload.note.style).toEqual({
      color: '#9ad0ff',
      fontSize: 22,
      x: 0.25,
      y: 0.75,
      rotation: 2.5,
    })
    expect(
      JSON.parse(database.notes.get(payload.note.id)?.style ?? 'null'),
    ).toEqual(payload.note.style)
  })

  it('仅拖动位置时保留已有颜色、字号与旋转', async () => {
    const { database, env } = await makeEnvironment()
    seedNote(database, {
      version: 2,
      style: JSON.stringify({
        color: '#ffe98a',
        fontSize: 20,
        rotation: 1.5,
      }),
    })
    database.revision = 3

    const response = await writeJson(
      env,
      '/api/admin-notes/note_0000000000000001',
      'PATCH',
      { style: { x: 0.2, y: 0.8 }, version: 2 },
      ADMIN_COOKIE,
    )

    expect(response.status).toBe(200)
    const payload = (await response.json()) as NoteResponse
    expect(payload.note.style).toEqual({
      color: '#ffe98a',
      fontSize: 20,
      rotation: 1.5,
      x: 0.2,
      y: 0.8,
    })
    expect(payload.note.version).toBe(3)
    expect(payload.revision).toBe(4)
  })
})

describe('管理员笔记输入校验', () => {
  it.each([
    ['空标题', { title: '   ', body: '正文' }, 'invalid_title'],
    ['超长标题', { title: '字'.repeat(81), body: '正文' }, 'invalid_title'],
    ['非文本标题', { title: 123, body: '正文' }, 'invalid_title'],
    ['空正文', { title: '标题', body: '   ' }, 'invalid_body'],
    ['超长正文', { title: '标题', body: '字'.repeat(4001) }, 'invalid_body'],
    ['空样式', { title: '标题', body: '正文', style: {} }, 'invalid_style'],
    [
      '越界位置',
      { title: '标题', body: '正文', style: { x: 2 } },
      'invalid_style',
    ],
    [
      '非法颜色',
      { title: '标题', body: '正文', style: { color: 'red' } },
      'invalid_style',
    ],
    [
      '未知样式字段',
      { title: '标题', body: '正文', style: { shadow: true } },
      'invalid_style',
    ],
    ['缺少字段', {}, 'invalid_title'],
  ])('创建时拒绝%s', async (_label, body, code) => {
    const { database, env } = await makeEnvironment()

    const response = await writeJson(
      env,
      '/api/admin-notes',
      'POST',
      body,
      ADMIN_COOKIE,
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code })
    expect(database.notes.size).toBe(0)
  })

  it.each([
    ['缺少版本', { title: '标题' }, 'invalid_version'],
    ['版本为零', { title: '标题', version: 0 }, 'invalid_version'],
    ['版本非整数', { title: '标题', version: 1.5 }, 'invalid_version'],
    ['版本非数字', { title: '标题', version: 'abc' }, 'invalid_version'],
    ['没有更新字段', { version: 1 }, 'invalid_note'],
    ['超长标题', { title: '字'.repeat(81), version: 1 }, 'invalid_title'],
    ['空正文', { body: '   ', version: 1 }, 'invalid_body'],
    ['非法样式', { style: { fontSize: 99 }, version: 1 }, 'invalid_style'],
  ])('更新时拒绝%s', async (_label, body, code) => {
    const { database, env } = await makeEnvironment()
    seedNote(database)

    const response = await writeJson(
      env,
      '/api/admin-notes/note_0000000000000001',
      'PATCH',
      body,
      ADMIN_COOKIE,
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code })
    expect(database.notes.get('note_0000000000000001')).toMatchObject({
      title: '标题',
      body: '正文',
      version: 1,
    })
  })

  it.each([
    ['缺少版本', '/api/admin-notes/note_0000000000000001'],
    ['版本为零', '/api/admin-notes/note_0000000000000001?version=0'],
    ['版本非整数', '/api/admin-notes/note_0000000000000001?version=1.5'],
    ['版本非数字', '/api/admin-notes/note_0000000000000001?version=abc'],
  ])('删除时拒绝%s', async (_label, path) => {
    const { database, env } = await makeEnvironment()
    seedNote(database)

    const response = await request(env, path, {
      method: 'DELETE',
      cookie: ADMIN_COOKIE,
    })

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'invalid_version' })
    expect(database.notes.get('note_0000000000000001')?.deleted_at).toBeNull()
  })
})

describe('管理员身份公开字段', () => {
  it('publicUser 只输出白名单字段并返回真实管理员标记', () => {
    const base: UserRow = {
      id: 'user-1',
      email: 'user@example.com',
      display_name: '用户',
      password_hash: 'stored-hash',
      created_at: 1,
    }

    expect(publicUser(base)).toEqual({
      id: 'user-1',
      email: 'user@example.com',
      displayName: '用户',
      createdAt: 1,
      isAdmin: false,
    })
    expect(publicUser({ ...base, is_admin: 1 })).toEqual({
      id: 'user-1',
      email: 'user@example.com',
      displayName: '用户',
      createdAt: 1,
      isAdmin: true,
    })
  })

  it('会话接口返回真实管理员标记且不泄露密码哈希', async () => {
    const { env } = await makeEnvironment()

    const adminResponse = await request(env, '/api/auth/session', {
      cookie: ADMIN_COOKIE,
      origin: null,
    })
    expect(adminResponse.status).toBe(200)
    const adminPayload = (await adminResponse.json()) as {
      user: Record<string, unknown>
    }
    expect(adminPayload.user).toEqual({
      id: 'admin-1',
      email: 'admin@example.com',
      displayName: '管理员',
      createdAt: 1,
      isAdmin: true,
    })
    expect(adminPayload.user).not.toHaveProperty('password_hash')

    const memberResponse = await request(env, '/api/auth/session', {
      cookie: MEMBER_COOKIE,
      origin: null,
    })
    expect(memberResponse.status).toBe(200)
    expect(await memberResponse.json()).toMatchObject({
      user: { id: 'member-1', isAdmin: false },
    })
  })
})
