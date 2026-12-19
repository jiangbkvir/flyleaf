import { IS_EXTENSION_BUILD } from './runtime'
import type { MessageTranslator } from '@/lib/i18n/types'
import { translateCurrentMessage } from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'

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

export async function requestExtensionHostPermission(
  input: string,
  translate: MessageTranslator = translateCurrentMessage,
) {
  const api = extensionPermissions()
  if (!api) return true
  const origin = extensionHostPattern(input)
  if (!origin || !api.request) {
    throw new LocalizedError(translate('platform.permissionUnavailable'))
  }
  return api.request({ origins: [origin] })
}

export async function ensureExtensionHostPermission(
  input: string,
  translate: MessageTranslator = translateCurrentMessage,
) {
  if (await hasExtensionHostPermission(input)) return true
  throw new LocalizedError(translate('platform.permissionRequired'))
}
