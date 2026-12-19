import { Hono } from 'hono'
import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import {
  clientIp,
  bearerToken,
  changePassword,
  createBearerSession,
  createSession,
  currentUser,
  destroyBearerSession,
  destroySession,
  hashPassword,
  pkceS256,
  publicUser,
  randomHex,
  sha256,
  verifyPassword,
  verifyTurnstile,
} from './auth'
import { checkRateLimit } from './rate-limit'
import wallpapers from './wallpapers'
import {
  filterPublicData,
  isProfilePayload,
  isValidEmail,
  isValidSlug,
  makeDefaultSlug,
} from './data'
import type {
  AdminNoteRow,
  Env,
  MediaRow,
  ProfilePayload,
  ProfileRow,
  UserRow,
} from './types'
import {
  MAX_IMAGE_BYTES,
  MAX_ACCOUNT_BYTES,
  matchesMediaSignature,
  mediaExtensionForType,
  mediaLimitForType,
} from '../shared/media'
import type { AdminNoteStyle } from '../src/types'
import {
  translateWorkerError,
  type WorkerErrorKey,
} from './i18n'

type AppEnv = { Bindings: Env }
type AppContext = Context<AppEnv>

const app = new Hono<AppEnv>()
const MAX_PROFILE_BYTES = 2_000_000
const ADMIN_NOTE_TITLE_MAX = 80
const ADMIN_NOTE_BODY_MAX = 4_000
const ADMIN_NOTE_RATE_LIMIT = 30
const ADMIN_NOTE_RATE_WINDOW_MS = 60_000
const EXTENSION_AUTH_CODE_TTL_MS = 5 * 60 * 1000
const EXTENSION_ID_PATTERN = /^[a-p]{32}$/
const PKCE_CHALLENGE_PATTERN = /^[A-Za-z0-9_-]{43}$/
const EXTENSION_STATE_PATTERN = /^[A-Za-z0-9._~-]{16,256}$/
const PKCE_VERIFIER_PATTERN = /^[A-Za-z0-9._~-]{43,128}$/

function fail(
  c: AppContext,
  status: ContentfulStatusCode,
  code: string,
  key: WorkerErrorKey,
  params?: Record<string, string | number | undefined>,
) {
  return c.json(
    {
      error: translateWorkerError(c.req.raw, key, params),
      code,
    },
    status,
  )
}

function configuredExtensionOrigin(extensionId?: string) {
  return extensionId && EXTENSION_ID_PATTERN.test(extensionId)
    ? `chrome-extension://${extensionId}`
    : null
}

function isAllowedExtensionOrigin(origin: string | undefined, extensionId?: string) {
  const expectedOrigin = configuredExtensionOrigin(extensionId)
  return Boolean(expectedOrigin && origin === expectedOrigin)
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
  if (!user) {
    return {
      user: null,
      response: fail(c, 401, 'unauthorized', 'common.unauthorized'),
    }
  }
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

async function profileConflict(c: AppContext, userId: string) {
  const profile = await getProfile(userId, c.env.DB)
  if (!profile) {
    return fail(c, 409, 'profile_missing', 'profile.cloudMissing')
  }
  return c.json({
    error: translateWorkerError(c.req.raw, 'profile.versionConflict'),
    code: 'version_conflict',
    profile: { meta: profileMeta(profile), data: JSON.parse(profile.data) },
  }, 409)
}

async function slugAvailable(db: D1Database, slug: string, userId: string) {
  const row = await db
    .prepare('SELECT user_id FROM profiles WHERE slug = ?')
    .bind(slug)
    .first<{ user_id: string }>()
  return !row || row.user_id === userId
}

type PublicAdminNoteRow = Pick<
  AdminNoteRow,
  'id' | 'title' | 'body' | 'version' | 'created_at' | 'updated_at' | 'style'
>

const ADMIN_NOTE_STYLE_COLOR = /^#[0-9a-fA-F]{6}$/
const ADMIN_NOTE_STYLE_KEYS = new Set([
  'color',
  'fontSize',
  'x',
  'y',
  'rotation',
])

type ParsedAdminNoteStyle =
  | { ok: true; style: AdminNoteStyle }
  | { ok: false }

function parseAdminNoteStyle(value: unknown): ParsedAdminNoteStyle {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false }
  }
  const input = value as Record<string, unknown>
  const keys = Object.keys(input)
  if (
    keys.length === 0 ||
    keys.some((key) => !ADMIN_NOTE_STYLE_KEYS.has(key))
  ) {
    return { ok: false }
  }

  const style: AdminNoteStyle = {}
  if ('color' in input) {
    if (
      typeof input.color !== 'string' ||
      !ADMIN_NOTE_STYLE_COLOR.test(input.color)
    ) {
      return { ok: false }
    }
    style.color = input.color.toLowerCase()
  }
  if ('fontSize' in input) {
    if (
      typeof input.fontSize !== 'number' ||
      !Number.isInteger(input.fontSize) ||
      input.fontSize < 12 ||
      input.fontSize > 32
    ) {
      return { ok: false }
    }
    style.fontSize = input.fontSize
  }
  if ('x' in input) {
    if (
      typeof input.x !== 'number' ||
      !Number.isFinite(input.x) ||
      input.x < 0 ||
      input.x > 1
    ) {
      return { ok: false }
    }
    style.x = input.x
  }
  if ('y' in input) {
    if (
      typeof input.y !== 'number' ||
      !Number.isFinite(input.y) ||
      input.y < 0 ||
      input.y > 1
    ) {
      return { ok: false }
    }
    style.y = input.y
  }
  if ('rotation' in input) {
    if (
      typeof input.rotation !== 'number' ||
      !Number.isFinite(input.rotation) ||
      input.rotation < -15 ||
      input.rotation > 15
    ) {
      return { ok: false }
    }
    style.rotation = input.rotation
  }
  return { ok: true, style }
}

function parseStoredAdminNoteStyle(
  value: string | null | undefined,
): AdminNoteStyle | null {
  if (!value) return null
  try {
    const parsed = parseAdminNoteStyle(JSON.parse(value) as unknown)
    return parsed.ok ? parsed.style : null
  } catch {
    return null
  }
}

function publicNote(row: PublicAdminNoteRow) {
  const style = parseStoredAdminNoteStyle(row.style)
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(style ? { style } : {}),
  }
}

async function isAdminUser(db: D1Database, userId: string) {
  const row = await db
    .prepare('SELECT 1 AS found FROM admin_users WHERE user_id = ?')
    .bind(userId)
    .first<{ found: number }>()
  return row?.found === 1
}

async function withAdminFlag(db: D1Database, user: UserRow) {
  return {
    ...user,
    is_admin: (await isAdminUser(db, user.id)) ? 1 : 0,
  }
}

async function requireAdmin(c: AppContext) {
  const auth = await requireUser(c)
  if (!auth.user) return { user: null, response: auth.response }
  if (!(await isAdminUser(c.env.DB, auth.user.id))) {
    return {
      user: null,
      response: fail(c, 403, 'forbidden', 'common.forbidden'),
    }
  }
  return { user: auth.user, response: null }
}

async function adminNoteRateLimited(c: AppContext, userId: string) {
  return !(await checkRateLimit(
    c.env.DB,
    `admin-note:${userId}`,
    ADMIN_NOTE_RATE_LIMIT,
    ADMIN_NOTE_RATE_WINDOW_MS,
  ))
}

function parseVersion(value: unknown) {
  const version =
    typeof value === 'string' && /^[1-9]\d*$/.test(value) ? Number(value) : value
  return typeof version === 'number' &&
    Number.isSafeInteger(version) &&
    version > 0
    ? version
    : null
}

async function readAdminNotesRevision(db: D1Database) {
  const row = await db
    .prepare('SELECT revision FROM admin_notes_meta WHERE id = 1')
    .first<{ revision: number }>()
  return row?.revision ?? 0
}

function visibleAdminNote(db: D1Database, id: string) {
  return db
    .prepare('SELECT * FROM admin_notes WHERE id = ? AND deleted_at IS NULL')
    .bind(id)
    .first<AdminNoteRow>()
}

function adminNoteConflict(c: AppContext, note: AdminNoteRow) {
  return c.json(
    {
      error: translateWorkerError(c.req.raw, 'adminNotes.versionConflict'),
      code: 'version_conflict',
      note: publicNote(note),
    },
    409,
  )
}

app.use('/api/*', async (c, next) => {
  c.header('cache-control', 'no-store')
  const vary = ['Accept-Language']
  c.header('x-content-type-options', 'nosniff')
  c.header(
    'content-security-policy',
    "sandbox; default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  )
  c.header('permissions-policy', 'camera=(), geolocation=(), microphone=(), payment=(), usb=()')
  c.header('referrer-policy', 'no-referrer')
  const origin = c.req.header('origin')
  const extensionOrigin = isAllowedExtensionOrigin(origin, c.env.CHROME_EXTENSION_ID)
  if (extensionOrigin && origin) {
    c.header('access-control-allow-origin', origin)
    c.header('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
    c.header(
      'access-control-allow-headers',
      'Authorization, Content-Type, Range, Accept-Language',
    )
    c.header('access-control-expose-headers', 'Accept-Ranges, Content-Length, Content-Range, ETag')
    vary.push('Origin')
  }
  c.header('vary', vary.join(', '))
  if (c.req.method === 'OPTIONS') {
    if (!extensionOrigin) {
      return fail(c, 403, 'origin_mismatch', 'common.originMismatch')
    }
    return c.body(null, 204)
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method)) {
    if (origin) {
      try {
        const isSameOrigin = origin === new URL(c.req.url).origin
        const hasBearer = /^Bearer [a-f0-9]{64}$/i.test(
          c.req.header('authorization') ?? '',
        )
        const isTokenExchange = c.req.path === '/api/auth/extension/token'
        if (!isSameOrigin && !extensionOrigin) {
          return fail(c, 403, 'origin_mismatch', 'common.originMismatch')
        }
        if (extensionOrigin && !hasBearer && !isTokenExchange) {
          return fail(
            c,
            403,
            'authorization_required',
            'common.extensionAuthorizationRequired',
          )
        }
      } catch {
        return fail(c, 403, 'origin_mismatch', 'common.originMismatch')
      }
    }
  }
  await next()
})

app.post('/api/auth/register', async (c) => {
  const ip = clientIp(c)
  if (!(await checkRateLimit(c.env.DB, `register:${ip}`, 5, 10 * 60_000))) {
    return fail(c, 429, 'rate_limited', 'common.rateLimited')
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

  if (!isValidEmail(email)) {
    return fail(c, 400, 'invalid_email', 'auth.invalidEmail')
  }
  if (password.length < 8 || password.length > 128) {
    return fail(c, 400, 'invalid_password', 'auth.passwordLength')
  }
  if (displayName.length > 32) {
    return fail(c, 400, 'invalid_name', 'auth.displayNameTooLong')
  }
  if (!(await verifyTurnstile(c, body.turnstileToken))) {
    return fail(c, 403, 'turnstile_failed', 'auth.turnstileFailed')
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>()
  if (existing) {
    return fail(c, 409, 'email_taken', 'auth.emailTaken')
  }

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
      user: { id: userId, email, displayName, createdAt: now, isAdmin: false },
      profile: null,
    },
    201,
  )
})

app.post('/api/auth/login', async (c) => {
  const ip = clientIp(c)
  if (!(await checkRateLimit(c.env.DB, `login:${ip}`, 10, 10 * 60_000))) {
    return fail(c, 429, 'rate_limited', 'common.rateLimited')
  }
  const body = await readJson<{
    email?: string
    password?: string
    turnstileToken?: string
  }>(c, {})
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  if (!isValidEmail(email) || !password) {
    return fail(c, 400, 'invalid_credentials', 'auth.missingCredentials')
  }
  if (!(await verifyTurnstile(c, body.turnstileToken))) {
    return fail(c, 403, 'turnstile_failed', 'auth.turnstileFailed')
  }

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow>()
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return fail(c, 401, 'invalid_credentials', 'auth.invalidCredentials')
  }
  await createSession(c, user.id)
  const profile = await getProfile(user.id, c.env.DB)
  return c.json({
    user: publicUser(await withAdminFlag(c.env.DB, user)),
    profile: profile ? profileMeta(profile) : null,
  })
})

app.post('/api/auth/extension/authorize', async (c) => {
  const extensionId = c.env.CHROME_EXTENSION_ID
  if (!configuredExtensionOrigin(extensionId)) {
    return fail(
      c,
      503,
      'extension_not_configured',
      'auth.extensionNotConfigured',
    )
  }
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  if (
    !(await checkRateLimit(
      c.env.DB,
      `extension-auth:${auth.user.id}`,
      10,
      10 * 60_000,
    ))
  ) {
    return fail(c, 429, 'rate_limited', 'auth.extensionRateLimited')
  }
  const body = await readJson<{
    redirectUri?: string
    state?: string
    codeChallenge?: string
  }>(c, {})
  let redirectUri: URL
  try {
    redirectUri = new URL(String(body.redirectUri ?? ''))
  } catch {
    return fail(c, 400, 'invalid_redirect_uri', 'auth.invalidRedirectUri')
  }
  const expectedRedirectOrigin = `https://${extensionId}.chromiumapp.org`
  if (
    redirectUri.origin !== expectedRedirectOrigin ||
    redirectUri.pathname !== '/' ||
    redirectUri.username ||
    redirectUri.password ||
    redirectUri.search ||
    redirectUri.hash
  ) {
    return fail(c, 400, 'invalid_redirect_uri', 'auth.invalidRedirectUri')
  }
  const state = String(body.state ?? '')
  const codeChallenge = String(body.codeChallenge ?? '')
  if (!EXTENSION_STATE_PATTERN.test(state)) {
    return fail(c, 400, 'invalid_state', 'auth.invalidState')
  }
  if (!PKCE_CHALLENGE_PATTERN.test(codeChallenge)) {
    return fail(
      c,
      400,
      'invalid_code_challenge',
      'auth.invalidCodeChallenge',
    )
  }

  const now = Date.now()
  const code = randomHex(32)
  await c.env.DB.prepare('DELETE FROM extension_auth_codes WHERE expires_at <= ?')
    .bind(now)
    .run()
  await c.env.DB.prepare(
    `INSERT INTO extension_auth_codes
       (code_hash, user_id, code_challenge, redirect_uri, state, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      await sha256(code),
      auth.user.id,
      codeChallenge,
      redirectUri.toString(),
      state,
      now,
      now + EXTENSION_AUTH_CODE_TTL_MS,
    )
    .run()

  redirectUri.searchParams.set('code', code)
  redirectUri.searchParams.set('state', state)
  return c.json({ redirectUrl: redirectUri.toString() })
})

app.post('/api/auth/extension/token', async (c) => {
  const extensionId = c.env.CHROME_EXTENSION_ID
  const origin = c.req.header('origin')
  if (!configuredExtensionOrigin(extensionId) || !isAllowedExtensionOrigin(origin, extensionId)) {
    return fail(c, 403, 'origin_mismatch', 'common.originMismatch')
  }
  const body = await readJson<{ code?: string; codeVerifier?: string }>(c, {})
  const code = String(body.code ?? '')
  const codeVerifier = String(body.codeVerifier ?? '')
  if (!/^[a-f0-9]{64}$/i.test(code) || !PKCE_VERIFIER_PATTERN.test(codeVerifier)) {
    return fail(
      c,
      400,
      'invalid_authorization_code',
      'auth.invalidAuthorizationCode',
    )
  }

  const now = Date.now()
  const authorization = await c.env.DB.prepare(
    `DELETE FROM extension_auth_codes
      WHERE code_hash = ? AND expires_at > ?
      RETURNING user_id, code_challenge`,
  )
    .bind(await sha256(code), now)
    .first<{ user_id: string; code_challenge: string }>()
  if (!authorization || (await pkceS256(codeVerifier)) !== authorization.code_challenge) {
    return fail(
      c,
      400,
      'invalid_authorization_code',
      'auth.invalidAuthorizationCode',
    )
  }

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(authorization.user_id)
    .first<UserRow>()
  if (!user) {
    return fail(
      c,
      400,
      'invalid_authorization_code',
      'auth.invalidAuthorizationCode',
    )
  }

  const session = await createBearerSession(c, user.id)
  return c.json({
    accessToken: session.accessToken,
    expiresAt: session.expiresAt,
    user: publicUser(await withAdminFlag(c.env.DB, user)),
  })
})

app.post('/api/auth/extension/revoke', async (c) => {
  if (!bearerToken(c.req.header('authorization') ?? undefined)) {
    return fail(c, 401, 'unauthorized', 'common.unauthorized')
  }
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  await destroyBearerSession(c)
  return c.json({ ok: true })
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
    return fail(c, 400, 'invalid_profile', 'profile.invalidPayload')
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
  if (new TextEncoder().encode(serialized).byteLength > MAX_PROFILE_BYTES) {
    return fail(c, 413, 'profile_too_large', 'profile.tooLarge')
  }

  const now = Date.now()
  if (!existing) {
    if (Number(body.version ?? 0) > 0) {
      return fail(c, 409, 'profile_missing', 'profile.cloudMissing')
    }
    let slug = makeDefaultSlug(auth.user.id)
    if (!(await slugAvailable(c.env.DB, slug, auth.user.id))) {
      slug = `${slug}-${randomHex(2)}`
    }
    const result = await c.env.DB.prepare(
      `INSERT INTO profiles (user_id, slug, is_public, version, data, updated_at)
       VALUES (?, ?, 0, 1, ?, ?) ON CONFLICT DO NOTHING`,
    )
      .bind(auth.user.id, slug, serialized, now)
      .run()
    if (result.meta.changes !== 1) return profileConflict(c, auth.user.id)
    const created = await getProfile(auth.user.id, c.env.DB)
    return c.json({ profile: created ? profileMeta(created) : null }, 201)
  }

  if (Number(body.version) !== existing.version) {
    return profileConflict(c, auth.user.id)
  }

  const result = await c.env.DB.prepare(
    'UPDATE profiles SET data = ?, version = ?, updated_at = ? WHERE user_id = ? AND version = ?',
  )
    .bind(serialized, existing.version + 1, now, auth.user.id, existing.version)
    .run()
  if (result.meta.changes !== 1) return profileConflict(c, auth.user.id)
  const updated = await getProfile(auth.user.id, c.env.DB)
  return c.json({ profile: updated ? profileMeta(updated) : null })
})

app.patch('/api/me/share', async (c) => {
  const auth = await requireUser(c)
  if (!auth.user) return auth.response
  const body = await readJson<{ isPublic?: boolean; slug?: string }>(c, {})
  const profile = await getProfile(auth.user.id, c.env.DB)
  if (!profile) {
    return fail(c, 409, 'profile_missing', 'profile.syncRequired')
  }

  const slug = String(body.slug ?? profile.slug).trim().toLowerCase()
  if (!isValidSlug(slug)) {
    return fail(c, 400, 'invalid_slug', 'profile.invalidSlug')
  }
  if (!(await slugAvailable(c.env.DB, slug, auth.user.id))) {
    return fail(c, 409, 'slug_taken', 'profile.slugTaken')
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
      return fail(c, 400, 'invalid_name', 'auth.displayNameInvalid')
    }
    await c.env.DB.prepare('UPDATE users SET display_name = ? WHERE id = ?')
      .bind(displayName, auth.user.id)
      .run()
  }

  if (body.newPassword) {
    if (body.newPassword.length < 8 || body.newPassword.length > 128) {
      return fail(
        c,
        400,
        'invalid_password',
        'auth.newPasswordLength',
      )
    }
    if (
      !body.currentPassword ||
      !(await verifyPassword(body.currentPassword, auth.user.password_hash))
    ) {
      return fail(c, 403, 'wrong_password', 'auth.wrongPassword')
    }
    if (!(await changePassword(c, auth.user, body.newPassword))) {
      return fail(c, 409, 'account_changed', 'auth.accountChanged')
    }
  }

  const refreshed = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(auth.user.id)
    .first<UserRow>()
  return c.json({
    user: publicUser(refreshed ? await withAdminFlag(c.env.DB, refreshed) : auth.user),
  })
})

app.get('/api/admin-notes', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT id, title, body, version, created_at, updated_at, style
       FROM admin_notes
      WHERE deleted_at IS NULL
      ORDER BY updated_at DESC, id ASC`,
  ).all<PublicAdminNoteRow>()
  return c.json({
    notes: rows.results.map(publicNote),
    revision: await readAdminNotesRevision(c.env.DB),
  })
})

app.post('/api/admin-notes', async (c) => {
  const auth = await requireAdmin(c)
  if (!auth.user) return auth.response
  if (await adminNoteRateLimited(c, auth.user.id)) {
    return fail(c, 429, 'rate_limited', 'common.rateLimited')
  }

  const body = await readJson<{
    title?: unknown
    body?: unknown
    style?: unknown
  }>(c, {})
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const content = typeof body.body === 'string' ? body.body.trim() : ''
  if (!title || title.length > ADMIN_NOTE_TITLE_MAX) {
    return fail(c, 400, 'invalid_title', 'adminNotes.invalidTitle')
  }
  if (!content || content.length > ADMIN_NOTE_BODY_MAX) {
    return fail(c, 400, 'invalid_body', 'adminNotes.invalidBody')
  }
  let style: AdminNoteStyle | null = null
  if (body.style !== undefined) {
    const parsedStyle = parseAdminNoteStyle(body.style)
    if (!parsedStyle.ok) {
      return fail(c, 400, 'invalid_style', 'adminNotes.invalidStyle')
    }
    style = parsedStyle.style
  }

  const now = Date.now()
  const note: AdminNoteRow = {
    id: `note_${randomHex(8)}`,
    author_user_id: auth.user.id,
    title,
    body: content,
    version: 1,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    style: style ? JSON.stringify(style) : null,
  }
  await c.env.DB.prepare(
    `INSERT INTO admin_notes
       (id, author_user_id, title, body, version, created_at, updated_at, deleted_at, style)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
  )
    .bind(
      note.id,
      note.author_user_id,
      note.title,
      note.body,
      note.version,
      note.created_at,
      note.updated_at,
      note.style,
    )
    .run()
  const revision = await readAdminNotesRevision(c.env.DB)
  return c.json({ note: publicNote(note), revision }, 201)
})

app.patch('/api/admin-notes/:id', async (c) => {
  const auth = await requireAdmin(c)
  if (!auth.user) return auth.response
  if (await adminNoteRateLimited(c, auth.user.id)) {
    return fail(c, 429, 'rate_limited', 'common.rateLimited')
  }

  const body = await readJson<{
    title?: unknown
    body?: unknown
    style?: unknown
    version?: unknown
  }>(c, {})
  const version = parseVersion(body.version)
  if (version === null) {
    return fail(c, 400, 'invalid_version', 'adminNotes.invalidVersion')
  }
  const hasTitle = body.title !== undefined
  const hasBody = body.body !== undefined
  const hasStyle = body.style !== undefined
  if (!hasTitle && !hasBody && !hasStyle) {
    return fail(c, 400, 'invalid_note', 'adminNotes.invalidUpdate')
  }

  let nextTitle: string | null = null
  if (hasTitle) {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (!title || title.length > ADMIN_NOTE_TITLE_MAX) {
      return fail(c, 400, 'invalid_title', 'adminNotes.invalidTitle')
    }
    nextTitle = title
  }
  let nextBody: string | null = null
  if (hasBody) {
    const content = typeof body.body === 'string' ? body.body.trim() : ''
    if (!content || content.length > ADMIN_NOTE_BODY_MAX) {
      return fail(c, 400, 'invalid_body', 'adminNotes.invalidBody')
    }
    nextBody = content
  }
  let nextStyle: AdminNoteStyle | null = null
  if (hasStyle) {
    const parsedStyle = parseAdminNoteStyle(body.style)
    if (!parsedStyle.ok) {
      return fail(c, 400, 'invalid_style', 'adminNotes.invalidStyle')
    }
    nextStyle = parsedStyle.style
  }

  const existing = await visibleAdminNote(c.env.DB, c.req.param('id'))
  if (!existing) return fail(c, 404, 'not_found', 'adminNotes.notFound')
  if (existing.version !== version) return adminNoteConflict(c, existing)

  const title = nextTitle ?? existing.title
  const content = nextBody ?? existing.body
  const existingStyle = parseStoredAdminNoteStyle(existing.style)
  const mergedStyle = nextStyle
    ? { ...(existingStyle ?? {}), ...nextStyle }
    : existingStyle
  const style =
    mergedStyle && Object.keys(mergedStyle).length > 0
      ? JSON.stringify(mergedStyle)
      : null
  const now = Date.now()
  const result = await c.env.DB.prepare(
    `UPDATE admin_notes
        SET title = ?, body = ?, style = ?, version = version + 1, updated_at = ?
      WHERE id = ? AND version = ? AND deleted_at IS NULL`,
  )
    .bind(title, content, style, now, existing.id, version)
    .run()
  if (result.meta.changes < 1) {
    const latest = await visibleAdminNote(c.env.DB, existing.id)
    if (!latest) return fail(c, 404, 'not_found', 'adminNotes.notFound')
    return adminNoteConflict(c, latest)
  }

  const revision = await readAdminNotesRevision(c.env.DB)
  return c.json({
    note: publicNote({
      ...existing,
      title,
      body: content,
      style,
      version: version + 1,
      updated_at: now,
    }),
    revision,
  })
})

app.delete('/api/admin-notes/:id', async (c) => {
  const auth = await requireAdmin(c)
  if (!auth.user) return auth.response
  if (await adminNoteRateLimited(c, auth.user.id)) {
    return fail(c, 429, 'rate_limited', 'common.rateLimited')
  }

  const version = parseVersion(c.req.query('version'))
  if (version === null) {
    return fail(c, 400, 'invalid_version', 'adminNotes.invalidVersion')
  }
  const existing = await visibleAdminNote(c.env.DB, c.req.param('id'))
  if (!existing) return fail(c, 404, 'not_found', 'adminNotes.notFound')
  if (existing.version !== version) return adminNoteConflict(c, existing)

  const now = Date.now()
  const result = await c.env.DB.prepare(
    `UPDATE admin_notes
        SET deleted_at = ?, version = version + 1, updated_at = ?
      WHERE id = ? AND version = ? AND deleted_at IS NULL`,
  )
    .bind(now, now, existing.id, version)
    .run()
  if (result.meta.changes < 1) {
    const latest = await visibleAdminNote(c.env.DB, existing.id)
    if (!latest) return fail(c, 404, 'not_found', 'adminNotes.notFound')
    return adminNoteConflict(c, latest)
  }

  const revision = await readAdminNotesRevision(c.env.DB)
  return c.json({ ok: true, revision })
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
  if (!row) return fail(c, 404, 'not_found', 'profile.publicNotFound')
  let data
  try {
    data = filterPublicData(JSON.parse(row.data))
  } catch {
    return fail(c, 500, 'invalid_profile', 'profile.publicUnreadable')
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
  if (!form) return fail(c, 400, 'invalid_media', 'media.invalidUpload')
  const file = form.get('file')
  if (!file || typeof file === 'string') {
    return fail(c, 400, 'invalid_media', 'media.missingFile')
  }

  const limit = mediaLimitForType(file.type)
  if (limit === 0) {
    return fail(c, 415, 'invalid_type', 'media.unsupportedType')
  }
  if (file.size <= 0 || file.size > limit) {
    return fail(
      c,
      413,
      'media_too_large',
      limit === MAX_IMAGE_BYTES
        ? 'media.imageTooLarge'
        : 'media.videoTooLarge',
    )
  }
  const signature = new Uint8Array(await file.slice(0, 512).arrayBuffer())
  if (!matchesMediaSignature(file.type, signature, file.size)) {
    return fail(c, 415, 'invalid_type', 'media.signatureMismatch')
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
    return fail(c, 413, 'quota_exceeded', 'media.quotaExceeded')
  }

  const key = `media/${auth.user.id}/${id}${mediaExtensionForType(file.type)}`
  await c.env.MEDIA.put(key, file.stream(), {
    httpMetadata: {
      contentType: file.type,
      cacheControl: 'no-store',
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
  if (!row) return fail(c, 404, 'not_found', 'media.notFound')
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
  if (!row || mediaLimitForType(row.type) === 0) {
    return fail(c, 404, 'not_found', 'media.notFound')
  }

  let allowed = row.is_public === 1
  if (!allowed) {
    const user = await currentUser(c)
    allowed = user?.id === row.user_id
  }
  if (!allowed) return fail(c, 404, 'not_found', 'media.notFound')

  const range = c.req.header('range')
  const object = await c.env.MEDIA.get(
    row.r2_key,
    range ? { range: c.req.raw.headers } : undefined,
  )
  if (!object) return fail(c, 404, 'not_found', 'media.notFound')

  const headers = new Headers()
  headers.set('content-type', row.type)
  headers.set('x-content-type-options', 'nosniff')
  headers.set(
    'content-security-policy',
    "sandbox; default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  )
  headers.set('permissions-policy', 'camera=(), geolocation=(), microphone=(), payment=(), usb=()')
  headers.set('referrer-policy', 'no-referrer')
  headers.set('vary', 'Accept-Language, Origin, Cookie, Authorization')
  headers.set('etag', object.httpEtag)
  headers.set('accept-ranges', 'bytes')
  headers.set('cache-control', 'no-store')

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

app.route('/wallpapers/dynamic/video', wallpapers)

app.notFound(async (c) => {
  const response = await c.env.ASSETS.fetch(c.req.raw)
  const headers = new Headers(response.headers)
  for (const [key, value] of c.res.headers) {
    if (key === 'content-type') continue
    headers.set(key, value)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
})

app.onError((error, c) => {
  console.error(error)
  if (c.req.path.startsWith('/api/')) {
    return fail(c, 500, 'internal_error', 'common.internalError')
  }
  return c.text('Internal Server Error', 500)
})

export default app
