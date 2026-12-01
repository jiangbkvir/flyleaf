import type {
  CloudProfile,
  CloudUser,
  ProfileMeta,
  ProfilePayload,
  PublicProfile,
} from '@/types'

export class ApiError extends Error {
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

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('content-type', 'application/json')
  }
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers,
      credentials: 'same-origin',
    })
  } catch {
    throw new ApiError(0, '无法连接服务器，请检查网络后重试', 'network_error')
  }

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const payload = isJson ? await response.json().catch(() => null) : null
  if (!response.ok) {
    const body = payload as { error?: string; code?: string } | null
    throw new ApiError(
      response.status,
      body?.error ?? '请求失败，请稍后再试',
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
  return request<SessionResponse>('/auth/session')
}

export function login(input: {
  email: string
  password: string
  turnstileToken?: string
}) {
  return request<AuthResponse>('/auth/login', {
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
  return request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function logout() {
  return request<{ ok: boolean }>('/auth/logout', { method: 'POST' })
}

export function getMyProfile() {
  return request<{ profile: CloudProfile | null }>('/me/profile')
}

export function putMyProfile(data: ProfilePayload, version: number) {
  return request<{ profile: ProfileMeta | null }>('/me/profile', {
    method: 'PUT',
    body: JSON.stringify({ data, version }),
  })
}

export function updateShare(input: { isPublic: boolean; slug: string }) {
  return request<{ profile: ProfileMeta | null }>('/me/share', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function updateAccount(input: {
  displayName?: string
  currentPassword?: string
  newPassword?: string
}) {
  return request<{ user: CloudUser }>('/me/account', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function getPublicProfile(slug: string) {
  return request<PublicProfile>(`/public/${encodeURIComponent(slug)}`)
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
  return request<MediaQuota>('/me/media')
}

export function uploadMedia(id: string, file: File | Blob, name: string) {
  const form = new FormData()
  form.set('id', id)
  form.set('file', file, name)
  return request<{ media: { id: string; name: string; type: string; size: number } }>(
    '/me/media',
    { method: 'POST', body: form },
  )
}

export function deleteMedia(id: string) {
  return request<{ ok: boolean }>(`/me/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
