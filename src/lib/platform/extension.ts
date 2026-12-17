import type { CloudUser } from '@/types'
import { IS_EXTENSION_BUILD } from '@/lib/platform/runtime'

const API_BASE = 'https://nav.diaomao.icu'
const SESSION_KEY = 'flyleaf.extension.session'

interface ExtensionSession {
  accessToken: string
  expiresAt: number
}

interface ChromeStorageArea {
  get(key: string): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
  remove(key: string): Promise<void>
}

interface ChromeIdentity {
  getRedirectURL(path?: string): string
  launchWebAuthFlow(options: { url: string; interactive: boolean }): Promise<string | null>
}

interface ExtensionChromeApi {
  storage?: { local?: ChromeStorageArea }
  identity?: ChromeIdentity
}

function extensionChrome(): ExtensionChromeApi | null {
  if (!IS_EXTENSION_BUILD) return null
  return (globalThis as typeof globalThis & { chrome?: ExtensionChromeApi }).chrome ?? null
}

export async function getExtensionAccessToken() {
  const storage = extensionChrome()?.storage?.local
  if (!storage) return null
  const saved = (await storage.get(SESSION_KEY))[SESSION_KEY] as ExtensionSession | undefined
  if (!saved?.accessToken || saved.expiresAt <= Date.now()) {
    await storage.remove(SESSION_KEY)
    return null
  }
  return saved.accessToken
}

export async function saveExtensionSession(accessToken: string, expiresAt: number) {
  const storage = extensionChrome()?.storage?.local
  if (!storage) throw new Error('扩展本地存储不可用')
  await storage.set({ [SESSION_KEY]: { accessToken, expiresAt } satisfies ExtensionSession })
}

export async function clearExtensionSession() {
  await extensionChrome()?.storage?.local?.remove(SESSION_KEY)
}

function encodeBase64Url(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function randomVerifier() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return encodeBase64Url(bytes)
}

async function createChallenge(verifier: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return encodeBase64Url(new Uint8Array(digest))
}

interface ExtensionTokenResponse {
  accessToken: string
  expiresAt: number
  user: CloudUser
}

export async function authorizeExtension(): Promise<CloudUser> {
  const api = extensionChrome()
  if (!api?.identity || !api.storage?.local) {
    throw new Error('浏览器扩展身份接口不可用')
  }

  const redirectUri = api.identity.getRedirectURL()
  const state = randomVerifier()
  const verifier = randomVerifier()
  const authorizationUrl = new URL('/extension-auth', API_BASE)
  authorizationUrl.searchParams.set('redirect_uri', redirectUri)
  authorizationUrl.searchParams.set('state', state)
  authorizationUrl.searchParams.set('code_challenge', await createChallenge(verifier))

  const callback = await api.identity.launchWebAuthFlow({
    url: authorizationUrl.toString(),
    interactive: true,
  })
  if (!callback) throw new Error('授权已取消')

  const callbackUrl = new URL(callback)
  if (callbackUrl.origin !== new URL(redirectUri).origin) {
    throw new Error('扩展授权回调地址无效')
  }
  if (callbackUrl.searchParams.get('state') !== state) {
    throw new Error('扩展授权状态校验失败')
  }
  const code = callbackUrl.searchParams.get('code')
  if (!code) throw new Error(callbackUrl.searchParams.get('error') || '没有取得授权码')

  const response = await fetch(`${API_BASE}/api/auth/extension/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'omit',
    body: JSON.stringify({ code, codeVerifier: verifier }),
  })
  const payload = (await response.json().catch(() => null)) as
    | ExtensionTokenResponse
    | { error?: string }
    | null
  if (!response.ok || !payload || !('accessToken' in payload)) {
    throw new Error(
      payload && 'error' in payload ? payload.error || '扩展授权失败' : '扩展授权失败',
    )
  }
  await saveExtensionSession(payload.accessToken, payload.expiresAt)
  return payload.user
}
