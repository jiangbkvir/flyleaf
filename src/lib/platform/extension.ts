import type { CloudUser } from '@/types'
import type { MessageTranslator } from '@/lib/i18n/types'
import {
  currentLocale,
  translateCurrentMessage,
} from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'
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

export async function saveExtensionSession(
  accessToken: string,
  expiresAt: number,
  translate: MessageTranslator = translateCurrentMessage,
) {
  const storage = extensionChrome()?.storage?.local
  if (!storage) {
    throw new LocalizedError(
      translate('platform.extensionStorageUnavailable'),
    )
  }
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

export async function authorizeExtension(
  translate: MessageTranslator = translateCurrentMessage,
): Promise<CloudUser> {
  const api = extensionChrome()
  if (!api?.identity || !api.storage?.local) {
    throw new LocalizedError(
      translate('platform.extensionIdentityUnavailable'),
    )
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
  if (!callback) {
    throw new LocalizedError(translate('platform.authCancelled'))
  }

  const callbackUrl = new URL(callback)
  if (callbackUrl.origin !== new URL(redirectUri).origin) {
    throw new LocalizedError(translate('platform.invalidCallback'))
  }
  if (callbackUrl.searchParams.get('state') !== state) {
    throw new LocalizedError(translate('platform.stateMismatch'))
  }
  const code = callbackUrl.searchParams.get('code')
  if (!code) {
    throw new LocalizedError(translate('platform.missingAuthCode'))
  }

  const response = await fetch(`${API_BASE}/api/auth/extension/token`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'accept-language': currentLocale(),
    },
    credentials: 'omit',
    body: JSON.stringify({ code, codeVerifier: verifier }),
  })
  const payload = (await response.json().catch(() => null)) as
    | ExtensionTokenResponse
    | { error?: string }
    | null
  if (!response.ok || !payload || !('accessToken' in payload)) {
    throw new LocalizedError(
      payload && 'error' in payload
        ? payload.error || translate('platform.authFailed')
        : translate('platform.authFailed'),
    )
  }
  await saveExtensionSession(payload.accessToken, payload.expiresAt, translate)
  return payload.user
}
