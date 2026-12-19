import type {
  CloudProfile,
  CloudUser,
  ProfileMeta,
  ProfilePayload,
  PublicProfile,
} from '@/types'
import { mediaLimitForType, mediaLimitLabel } from '@/config/media'
import { formatFileSize } from '@/lib/utils'
import {
  clearExtensionSession,
  getExtensionAccessToken,
} from '@/lib/platform/extension'
import { IS_EXTENSION_BUILD } from '@/lib/platform/runtime'
import { currentLocale, translateCurrent } from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'

const EXTENSION_API_BASE = 'https://nav.diaomao.icu'

export class ApiError extends LocalizedError {
  status: number
  code: string
  payload: unknown

  constructor(status: number, message: string, code = 'request_failed', payload?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.payload = payload
  }
}

export async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('content-type', 'application/json')
  }
  if (!headers.has('accept-language')) {
    headers.set('accept-language', currentLocale())
  }
  const accessToken = IS_EXTENSION_BUILD ? await getExtensionAccessToken() : null
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`)
  let response: Response
  try {
    response = await fetch(`${IS_EXTENSION_BUILD ? EXTENSION_API_BASE : ''}/api${path}`, {
      ...init,
      headers,
      credentials: IS_EXTENSION_BUILD ? 'omit' : 'same-origin',
    })
  } catch {
    throw new ApiError(0, translateCurrent('api.networkError'), 'network_error')
  }

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const payload = isJson ? await response.json().catch(() => null) : null
  if (!response.ok) {
    if (IS_EXTENSION_BUILD && response.status === 401) {
      await clearExtensionSession()
    }
    const body = payload as { error?: string; code?: string } | null
    throw new ApiError(
      response.status,
      body?.error ?? translateCurrent('api.requestFailed'),
      body?.code ?? 'request_failed',
      payload,
    )
  }
  return payload as T
}

export interface SessionResponse {
  user: CloudUser | null
  profile: ProfileMeta | null
}

export interface AuthResponse {
  user: CloudUser
  profile: ProfileMeta | null
}

export function getSession() {
  return requestJson<SessionResponse>('/auth/session')
}

export function createExtensionAuthorization(input: {
  redirectUri: string
  state: string
  codeChallenge: string
}) {
  return requestJson<{ redirectUrl: string }>('/auth/extension/authorize', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function login(input: {
  email: string
  password: string
  turnstileToken?: string
}) {
  return requestJson<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function register(input: {
  email: string
  password: string
  displayName: string
  turnstileToken?: string
}) {
  return requestJson<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function logout() {
  if (IS_EXTENSION_BUILD) {
    return requestJson<{ ok: boolean }>('/auth/extension/revoke', { method: 'POST' }).finally(
      clearExtensionSession,
    )
  }
  return requestJson<{ ok: boolean }>('/auth/logout', { method: 'POST' })
}

export function getMyProfile() {
  return requestJson<{ profile: CloudProfile | null }>('/me/profile')
}

export function putMyProfile(data: ProfilePayload, version: number) {
  return requestJson<{ profile: ProfileMeta | null }>('/me/profile', {
    method: 'PUT',
    body: JSON.stringify({ data, version }),
  })
}

export function updateShare(input: { isPublic: boolean; slug: string }) {
  return requestJson<{ profile: ProfileMeta | null }>('/me/share', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function updateAccount(input: {
  displayName?: string
  currentPassword?: string
  newPassword?: string
}) {
  return requestJson<{ user: CloudUser }>('/me/account', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function getPublicProfile(slug: string) {
  return requestJson<PublicProfile>(`/public/${encodeURIComponent(slug)}`)
}

export interface MediaQuota {
  used: number
  limit: number
  items: Array<{
    id: string
    name: string
    type: string
    size: number
    createdAt: number
  }>
}

export function getMediaQuota() {
  return requestJson<MediaQuota>('/me/media')
}

export function uploadMedia(id: string, file: File | Blob, name: string) {
  const limit = mediaLimitForType(file.type)
  if (limit === 0) {
    throw new ApiError(
      415,
      translateCurrent('api.invalidMediaType'),
      'invalid_type',
    )
  }
  if (file.size > limit) {
    throw new ApiError(
      413,
      translateCurrent('api.mediaTooLarge', {
        limit: mediaLimitLabel(file.type),
        size: formatFileSize(file.size),
      }),
      'media_too_large',
    )
  }
  const form = new FormData()
  form.set('id', id)
  form.set('file', file, name)
  return requestJson<{ media: { id: string; name: string; type: string; size: number } }>(
    '/me/media',
    { method: 'POST', body: form },
  )
}

export function deleteMedia(id: string) {
  return requestJson<{ ok: boolean }>(`/me/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
