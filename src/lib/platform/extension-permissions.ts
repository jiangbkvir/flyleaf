import { IS_EXTENSION_BUILD } from './runtime'

interface ChromePermissions {
  contains?(permissions: { origins: string[] }): Promise<boolean>
  request?(permissions: { origins: string[] }): Promise<boolean>
}

function extensionPermissions(): ChromePermissions | null {
  if (!IS_EXTENSION_BUILD) return null
  return (
    globalThis as typeof globalThis & {
      chrome?: { permissions?: ChromePermissions }
    }
  ).chrome?.permissions ?? null
}

export function extensionHostPattern(input: string): string | null {
  let url: URL
  try {
    url = new URL(input)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (url.username || url.password) return null
  if (
    url.protocol === 'http:' &&
    url.hostname !== 'localhost' &&
    url.hostname !== '127.0.0.1'
  ) {
    return null
  }
  return `${url.origin}/*`
}

export async function hasExtensionHostPermission(input: string) {
  const api = extensionPermissions()
  if (!api) return true
  const origin = extensionHostPattern(input)
  if (!origin || !api.contains) return false
  return api.contains({ origins: [origin] })
}

export async function requestExtensionHostPermission(input: string) {
  const api = extensionPermissions()
  if (!api) return true
  const origin = extensionHostPattern(input)
  if (!origin || !api.request) {
    throw new Error('扩展无法申请此接口域名的访问权限')
  }
  return api.request({ origins: [origin] })
}

export async function ensureExtensionHostPermission(input: string) {
  if (await hasExtensionHostPermission(input)) return true
  throw new Error('自定义 API 尚未授权，请先在设置中授权接口域名')
}
