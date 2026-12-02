import { Hono } from 'hono'
import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import {
  checkRateLimit,
  clientIp,
  createSession,
  currentUser,
  destroySession,
  hashPassword,
  publicUser,
  randomHex,
  verifyPassword,
  verifyTurnstile,
} from './auth'
import {
  filterPublicData,
  isProfilePayload,
  isValidEmail,
  isValidSlug,
  makeDefaultSlug,
} from './data'
import type { Env, MediaRow, ProfilePayload, ProfileRow, UserRow } from './types'
import {
  MAX_ACCOUNT_BYTES,
  mediaLimitForType,
  mediaLimitLabel,
} from '../shared/media'

type AppEnv = { Bindings: Env }
type AppContext = Context<AppEnv>

const app = new Hono<AppEnv>()
const MAX_PROFILE_BYTES = 2_000_000

function fail(
  c: AppContext,
  status: ContentfulStatusCode,
  code: string,
  message: string,
) {
  return c.json({ error: message, code }, status)
}

async function readJson<T>(c: AppContext, fallback: T): Promise<T> {
  try {
    return await c.req.json<T>()
  } catch {
    return fallback
  }
}

async function requireUser(c: AppContext) {
  const user = await currentUser(c)
  if (!user) return { user: null, response: fail(c, 401, 'unauthorized', '请先登录') }
  return { user, response: null }
}

function profileMeta(row: ProfileRow) {
  return {
    slug: row.slug,
    isPublic: row.is_public === 1,
    version: row.version,
    updatedAt: row.updated_at,
  }
}

async function getProfile(userId: string, db: D1Database) {
  return db
    .prepare('SELECT * FROM profiles WHERE user_id = ?')
    .bind(userId)
    .first<ProfileRow>()
}

async function slugAvailable(db: D1Database, slug: string, userId: string) {
  const row = await db
    .prepare('SELECT user_id FROM profiles WHERE slug = ?')
    .bind(slug)
    .first<{ user_id: string }>()
  return !row || row.user_id === userId
}

function extensionFor(type: string) {
  switch (type) {
    case 'image/png':
      return '.png'
    case 'image/webp':
      return '.webp'
    case 'image/gif':
      return '.gif'
    case 'image/avif':
      return '.avif'
    case 'video/webm':
      return '.webm'
    default:
      return '.jpg'
  }
}

app.use('/api/*', async (c, next) => {
  c.header('cache-control', 'no-store')
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method)) {
    const origin = c.req.header('origin')
    if (origin) {
      try {
        if (new URL(origin).host !== new URL(c.req.url).host) {
          return fail(c, 403, 'origin_mismatch', '请求来源不合法')
        }
      } catch {
        return fail(c, 403, 'origin_mismatch', '请求来源不合法')
      }
    }
  }
  await next()
})

app.post('/api/auth/register', async (c) => {
  const ip = clientIp(c)
  if (!checkRateLimit(`register:${ip}`, 5, 10 * 60_000)) {
    return fail(c, 429, 'rate_limited', '尝试过于频繁，请稍后再试')
  }
  const body = await readJson<{
    email?: string
    password?: string
    displayName?: string
    turnstileToken?: string
  }>(c, {})
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  const displayName = String(body.displayName ?? '').trim() || email.split('@')[0]

  if (!isValidEmail(email)) return fail(c, 400, 'invalid_email', '请输入有效的邮箱地址')
  if (password.length < 8 || password.length > 128) {
    return fail(c, 400, 'invalid_password', '密码需为 8–128 个字符')
  }
  if (displayName.length > 32) {
    return fail(c, 400, 'invalid_name', '昵称最多 32 个字符')
  }
  if (!(await verifyTurnstile(c, body.turnstileToken))) {
    return fail(c, 403, 'turnstile_failed', '人机验证未通过')
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>()
  if (existing) return fail(c, 409, 'email_taken', '该邮箱已注册，请直接登录')

  const userId = `usr_${randomHex(8)}`
  const now = Date.now()
  await c.env.DB.prepare(
    'INSERT INTO users (id, email, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(userId, email, displayName, await hashPassword(password), now)
    .run()
  await createSession(c, userId)

  return c.json(
    {
      user: { id: userId, email, displayName, createdAt: now },
      profile: null,
    },
    201,
  )
})

app.post('/api/auth/login', async (c) => {
  const ip = clientIp(c)
  if (!checkRateLimit(`login:${ip}`, 10, 10 * 60_000)) {
    return fail(c, 429, 'rate_limited', '尝试过于频繁，请稍后再试')
  }
  const body = await readJson<{
    email?: string
    password?: string
    turnstileToken?: string
  }>(c, {})
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  if (!isValidEmail(email) || !password) {
    return fail(c, 400, 'invalid_credentials', '请输入邮箱与密码')
  }
  if (!(await verifyTurnstile(c, body.turnstileToken))) {
    return fail(c, 403, 'turnstile_failed', '人机验证未通过')
  }

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow>()
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return fail(c, 401, 'invalid_credentials', '邮箱或密码不正确')
  }
  await createSession(c, user.id)
  const profile = await getProfile(user.id, c.env.DB)
  return c.json({
    user: publicUser(user),
    profile: profile ? profileMeta(profile) : null,
  })
})

app.post('/api/auth/logout', async (c) => {
  await destroySession(c)
  return c.json({ ok: true })
})

app.get('/api/auth/session', async (c) => {
  const user = await currentUser(c)
  if (!user) return c.json({ user: null, profile: null })
  const profile = await getProfile(user.id, c.env.DB)
  return c.json({
    user: publicUser(user),
    profile: profile ? profileMeta(profile) : null,
  })
})

app.get('/api/me/profile', async (c) => {
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  const profile = await getProfile(auth.user.id, c.env.DB)
  if (!profile) return c.json({ profile: null })
  return c.json({
    profile: {
      meta: profileMeta(profile),
      data: JSON.parse(profile.data),
    },
  })
})

app.put('/api/me/profile', async (c) => {
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  const body = await readJson<{ data?: unknown; version?: number }>(c, {})
  if (!isProfilePayload(body.data)) {
    return fail(c, 400, 'invalid_profile', '主页数据格式不正确')
  }
  const existing = await getProfile(auth.user.id, c.env.DB)
  const payload = { ...body.data } as ProfilePayload
  if (!payload.board && existing) {
    try {
      const previous = JSON.parse(existing.data) as ProfilePayload
      if (previous.board) payload.board = previous.board
    } catch {
      // Keep the incoming payload when the stored profile cannot be parsed.
    }
  }
  const serialized = JSON.stringify(payload)
  if (serialized.length > MAX_PROFILE_BYTES) {
    return fail(c, 413, 'profile_too_large', '主页数据超过 2MB')
  }

  const now = Date.now()
  if (!existing) {
    if (Number(body.version ?? 0) > 0) {
      return fail(c, 409, 'profile_missing', '云端主页不存在，请刷新后重试')
    }
    let slug = makeDefaultSlug(auth.user.id)
    if (!(await slugAvailable(c.env.DB, slug, auth.user.id))) {
      slug = `${slug}-${randomHex(2)}`
    }
    await c.env.DB.prepare(
      'INSERT INTO profiles (user_id, slug, is_public, version, data, updated_at) VALUES (?, ?, 0, 1, ?, ?)',
    )
      .bind(auth.user.id, slug, serialized, now)
      .run()
    const created = await getProfile(auth.user.id, c.env.DB)
    return c.json({ profile: created ? profileMeta(created) : null }, 201)
  }

  if (Number(body.version) !== existing.version) {
    return c.json(
      {
        error: '云端数据已在其他设备更新',
        code: 'version_conflict',
        profile: {
          meta: profileMeta(existing),
          data: JSON.parse(existing.data),
        },
      },
      409,
    )
  }

  await c.env.DB.prepare(
    'UPDATE profiles SET data = ?, version = ?, updated_at = ? WHERE user_id = ? AND version = ?',
  )
    .bind(serialized, existing.version + 1, now, auth.user.id, existing.version)
    .run()
  const updated = await getProfile(auth.user.id, c.env.DB)
  return c.json({ profile: updated ? profileMeta(updated) : null })
})

app.patch('/api/me/share', async (c) => {
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  const body = await readJson<{ isPublic?: boolean; slug?: string }>(c, {})
  const profile = await getProfile(auth.user.id, c.env.DB)
  if (!profile) return fail(c, 409, 'profile_missing', '请先完成一次数据同步')

  const slug = String(body.slug ?? profile.slug).trim().toLowerCase()
  if (!isValidSlug(slug)) {
    return fail(c, 400, 'invalid_slug', '分享地址需为 3–24 位小写字母、数字或连字符')
  }
  if (!(await slugAvailable(c.env.DB, slug, auth.user.id))) {
    return fail(c, 409, 'slug_taken', '这个分享地址已被占用')
  }
  const isPublic = body.isPublic === true
  await c.env.DB.prepare(
    'UPDATE profiles SET slug = ?, is_public = ?, updated_at = ? WHERE user_id = ?',
  )
    .bind(slug, isPublic ? 1 : 0, Date.now(), auth.user.id)
    .run()
  const updated = await getProfile(auth.user.id, c.env.DB)
  return c.json({ profile: updated ? profileMeta(updated) : null })
})

app.patch('/api/me/account', async (c) => {
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  const body = await readJson<{
    displayName?: string
    currentPassword?: string
    newPassword?: string
  }>(c, {})

  const displayName = body.displayName?.trim()
  if (displayName !== undefined) {
    if (!displayName || displayName.length > 32) {
      return fail(c, 400, 'invalid_name', '昵称需为 1–32 个字符')
    }
    await c.env.DB.prepare('UPDATE users SET display_name = ? WHERE id = ?')
      .bind(displayName, auth.user.id)
      .run()
  }

  if (body.newPassword) {
    if (body.newPassword.length < 8 || body.newPassword.length > 128) {
      return fail(c, 400, 'invalid_password', '新密码需为 8–128 个字符')
    }
    if (
      !body.currentPassword ||
      !(await verifyPassword(body.currentPassword, auth.user.password_hash))
    ) {
      return fail(c, 403, 'wrong_password', '当前密码不正确')
    }
    await c.env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
      .bind(await hashPassword(body.newPassword), auth.user.id)
      .run()
  }

  const refreshed = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(auth.user.id)
    .first<UserRow>()
  return c.json({ user: refreshed ? publicUser(refreshed) : publicUser(auth.user) })
})

app.get('/api/public/:slug', async (c) => {
  const slug = c.req.param('slug').toLowerCase()
  const row = await c.env.DB.prepare(
    `SELECT p.*, u.display_name
       FROM profiles p
       JOIN users u ON u.id = p.user_id
      WHERE p.slug = ? AND p.is_public = 1`,
  )
    .bind(slug)
    .first<ProfileRow & { display_name: string }>()
  if (!row) return fail(c, 404, 'not_found', '这个主页不存在或未公开')
  let data
  try {
    data = filterPublicData(JSON.parse(row.data))
  } catch {
    return fail(c, 500, 'invalid_profile', '主页数据暂时无法读取')
  }
  return c.json({
    displayName: row.display_name,
    slug: row.slug,
    updatedAt: row.updated_at,
    data,
  })
})

app.get('/api/me/media', async (c) => {
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  const rows = await c.env.DB.prepare(
    'SELECT id, name, type, size, created_at FROM media WHERE user_id = ? ORDER BY created_at DESC',
  )
    .bind(auth.user.id)
    .all<Omit<MediaRow, 'r2_key' | 'user_id'>>()
  const used = rows.results.reduce((total, row) => total + row.size, 0)
  return c.json({
    used,
    limit: MAX_ACCOUNT_BYTES,
    items: rows.results.map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      size: row.size,
      createdAt: row.created_at,
    })),
  })
})

app.post('/api/me/media', async (c) => {
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  const form = await c.req.formData().catch(() => null)
  if (!form) return fail(c, 400, 'invalid_media', '上传数据不正确')
  const file = form.get('file')
  if (!(file instanceof File)) return fail(c, 400, 'invalid_media', '请选择要上传的文件')

  const limit = mediaLimitForType(file.type)
  if (limit === 0) return fail(c, 415, 'invalid_type', '仅支持图片、MP4 或 WebM 视频')
  if (file.size <= 0 || file.size > limit) {
    return fail(c, 413, 'media_too_large', mediaLimitLabel(file.type))
  }

  const requestedId = String(form.get('id') ?? '')
  const id = /^[a-zA-Z0-9_-]{8,64}$/.test(requestedId)
    ? requestedId
    : `media_${randomHex(8)}`
  const existing = await c.env.DB.prepare(
    'SELECT * FROM media WHERE id = ? AND user_id = ?',
  )
    .bind(id, auth.user.id)
    .first<MediaRow>()
  if (existing) {
    return c.json({
      media: {
        id: existing.id,
        name: existing.name,
        type: existing.type,
        size: existing.size,
      },
    })
  }

  const quota = await c.env.DB.prepare(
    'SELECT COALESCE(SUM(size), 0) AS used FROM media WHERE user_id = ?',
  )
    .bind(auth.user.id)
    .first<{ used: number }>()
  if ((quota?.used ?? 0) + file.size > MAX_ACCOUNT_BYTES) {
    return fail(c, 413, 'quota_exceeded', '媒体空间已用完（每个账号 500MB）')
  }

  const key = `media/${auth.user.id}/${id}${extensionFor(file.type)}`
  await c.env.MEDIA.put(key, file.stream(), {
    httpMetadata: {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000, immutable',
    },
  })
  await c.env.DB.prepare(
    'INSERT INTO media (id, user_id, name, type, size, r2_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(
      id,
      auth.user.id,
      file.name.slice(0, 120),
      file.type,
      file.size,
      key,
      Date.now(),
    )
    .run()
  return c.json(
    {
      media: { id, name: file.name.slice(0, 120), type: file.type, size: file.size },
    },
    201,
  )
})

app.delete('/api/me/media/:id', async (c) => {
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  const row = await c.env.DB.prepare(
    'SELECT * FROM media WHERE id = ? AND user_id = ?',
  )
    .bind(c.req.param('id'), auth.user.id)
    .first<MediaRow>()
  if (!row) return fail(c, 404, 'not_found', '媒体不存在')
  await c.env.MEDIA.delete(row.r2_key)
  await c.env.DB.prepare('DELETE FROM media WHERE id = ?').bind(row.id).run()
  return c.json({ ok: true })
})

app.get('/api/media/:id', async (c) => {
  const row = await c.env.DB.prepare(
    `SELECT m.*, p.is_public
       FROM media m
       LEFT JOIN profiles p ON p.user_id = m.user_id
      WHERE m.id = ?`,
  )
    .bind(c.req.param('id'))
    .first<MediaRow & { is_public: number | null }>()
  if (!row) return fail(c, 404, 'not_found', '媒体不存在')

  let allowed = row.is_public === 1
  if (!allowed) {
    const user = await currentUser(c)
    allowed = user?.id === row.user_id
  }
  if (!allowed) return fail(c, 404, 'not_found', '媒体不存在')

  const range = c.req.header('range')
  const object = await c.env.MEDIA.get(
    row.r2_key,
    range ? { range: c.req.raw.headers } : undefined,
  )
  if (!object) return fail(c, 404, 'not_found', '媒体不存在')

  const headers = new Headers()
  object.writeHttpMetadata(headers)
  headers.set('etag', object.httpEtag)
  headers.set('accept-ranges', 'bytes')
  headers.set(
    'cache-control',
    row.is_public === 1
      ? 'public, max-age=31536000, immutable'
      : 'private, max-age=3600',
  )

  if (object.range && 'offset' in object.range) {
    const offset = object.range.offset ?? 0
    const length =
      'length' in object.range && object.range.length
        ? object.range.length
        : object.size - offset
    headers.set('content-range', `bytes ${offset}-${offset + length - 1}/${object.size}`)
    headers.set('content-length', String(length))
    return new Response(object.body, { status: 206, headers })
  }

  return new Response(object.body, { headers })
})

app.notFound((c) => c.env.ASSETS.fetch(c.req.raw))

app.onError((error, c) => {
  console.error(error)
  if (c.req.path.startsWith('/api/')) {
    return fail(c, 500, 'internal_error', '服务器暂时不可用，请稍后重试')
  }
  return c.text('Internal Server Error', 500)
})

export default app
