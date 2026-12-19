import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import type { Context } from 'hono'
import type { Env, UserRow } from './types'

export const SESSION_COOKIE = 'flyleaf_session'
const SESSION_TTL = 30 * 24 * 60 * 60 * 1000
const PBKDF2_ITERATIONS = 100_000
const BEARER_TOKEN_PATTERN = /^Bearer ([a-f0-9]{64})$/i

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(hex: string) {
  const bytes = new Uint8Array(hex.length / 2)
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
  }
  return bytes
}

export function randomHex(byteLength = 32) {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return bytesToHex(bytes)
}

export async function sha256(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return bytesToHex(new Uint8Array(digest))
}

export async function pkceS256(verifier: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  const bytes = new Uint8Array(digest)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export async function hashPassword(password: string) {
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    256,
  )
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, iterationText, saltHex, hashHex] = stored.split('$')
  if (scheme !== 'pbkdf2' || !saltHex || !hashHex) return false
  const iterations = Number.parseInt(iterationText, 10)
  if (iterations !== PBKDF2_ITERATIONS) return false
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations,
      hash: 'SHA-256',
    },
    key,
    256,
  )
  const actual = bytesToHex(new Uint8Array(bits))
  if (actual.length !== hashHex.length) return false
  let mismatch = 0
  for (let index = 0; index < actual.length; index += 1) {
    mismatch |= actual.charCodeAt(index) ^ hashHex.charCodeAt(index)
  }
  return mismatch === 0
}

export async function createSession(
  c: Context<{ Bindings: Env }>,
  userId: string,
) {
  const token = randomHex(32)
  const expiresAt = await storeSession(c, userId, token)

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Lax',
    path: '/',
    maxAge: Math.floor((expiresAt - Date.now()) / 1000),
  })
}

export async function createBearerSession(
  c: Context<{ Bindings: Env }>,
  userId: string,
) {
  const accessToken = randomHex(32)
  const expiresAt = await storeSession(c, userId, accessToken)
  return { accessToken, expiresAt }
}

async function storeSession(
  c: Context<{ Bindings: Env }>,
  userId: string,
  token: string,
) {
  const now = Date.now()
  const expiresAt = now + SESSION_TTL
  await c.env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now).run()
  await c.env.DB.prepare(
    'INSERT INTO sessions (id, user_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(
      await sha256(token),
      userId,
      now,
      expiresAt,
      (c.req.header('user-agent') ?? '').slice(0, 240),
    )
    .run()
  return expiresAt
}

export async function destroySession(c: Context<{ Bindings: Env }>) {
  const token = getCookie(c, SESSION_COOKIE)
  if (token) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?')
      .bind(await sha256(token))
      .run()
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
}

export async function destroyBearerSession(c: Context<{ Bindings: Env }>) {
  const token = bearerToken(c.req.header('authorization'))
  if (!token) return false
  await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?')
    .bind(await sha256(token))
    .run()
  return true
}

export function bearerToken(authorization: string | undefined) {
  return authorization?.match(BEARER_TOKEN_PATTERN)?.[1] ?? null
}

function sessionToken(c: Context<{ Bindings: Env }>) {
  const authorization = c.req.header('authorization')
  return authorization ? bearerToken(authorization) : getCookie(c, SESSION_COOKIE)
}

export async function currentUser(
  c: Context<{ Bindings: Env }>,
): Promise<UserRow | null> {
  const token = sessionToken(c)
  if (!token) return null
  const row = await c.env.DB.prepare(
    `SELECT u.id, u.email, u.display_name, u.password_hash, u.created_at,
            EXISTS (
              SELECT 1 FROM admin_users a WHERE a.user_id = u.id
            ) AS is_admin
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.id = ? AND s.expires_at > ?`,
  )
    .bind(await sha256(token), Date.now())
    .first<UserRow>()
  return row ?? null
}

export async function changePassword(
  c: Context<{ Bindings: Env }>,
  user: UserRow,
  password: string,
) {
  const token = sessionToken(c)
  if (!token) throw new Error('Password change requires an active session')
  const passwordHash = await hashPassword(password)
  const [updated] = await c.env.DB.batch([
    c.env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ? AND password_hash = ?')
      .bind(passwordHash, user.id, user.password_hash),
    c.env.DB.prepare(
      `DELETE FROM sessions WHERE user_id = ? AND id <> ?
       AND EXISTS (SELECT 1 FROM users WHERE id = ? AND password_hash = ?)`,
    ).bind(user.id, await sha256(token), user.id, passwordHash),
    c.env.DB.prepare(
      `DELETE FROM extension_auth_codes WHERE user_id = ?
       AND EXISTS (SELECT 1 FROM users WHERE id = ? AND password_hash = ?)`,
    ).bind(user.id, user.id, passwordHash),
  ])
  return updated.meta.changes === 1
}

export function publicUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    createdAt: user.created_at,
    isAdmin: user.is_admin === 1,
  }
}

export function clientIp(c: Context<{ Bindings: Env }>) {
  return (
    c.req.header('cf-connecting-ip') ??
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  )
}

export async function verifyTurnstile(
  c: Context<{ Bindings: Env }>,
  token: unknown,
) {
  const secret = c.env.TURNSTILE_SECRET
  if (!secret) return true
  if (typeof token !== 'string' || !token) return false
  const body = new URLSearchParams({
    secret,
    response: token,
    remoteip: clientIp(c),
  })
  const response = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    { method: 'POST', body },
  )
  if (!response.ok) return false
  const result = (await response.json()) as { success?: boolean }
  return result.success === true
}
