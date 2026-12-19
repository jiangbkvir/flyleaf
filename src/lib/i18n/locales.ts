import type { LocalePreference, SupportedLocale } from '@/types'

export const DEFAULT_LOCALE: SupportedLocale = 'en-US'
export const SOURCE_LOCALE: SupportedLocale = 'zh-CN'

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = [
  'zh-CN',
  'zh-TW',
  'en-US',
  'ja-JP',
]

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  'en-US': 'English',
  'ja-JP': '日本語',
}

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return (
    typeof value === 'string' &&
    (SUPPORTED_LOCALES as readonly string[]).includes(value)
  )
}

export function isLocalePreference(value: unknown): value is LocalePreference {
  return value === 'system' || isSupportedLocale(value)
}

export function matchLocale(tag: string): SupportedLocale | null {
  const normalized = tag.trim().replace(/_/g, '-').toLowerCase()
  if (!normalized) return null

  if (
    normalized === 'zh-tw' ||
    normalized === 'zh-hk' ||
    normalized === 'zh-mo' ||
    normalized.startsWith('zh-hant')
  ) {
    return 'zh-TW'
  }
  if (
    normalized === 'zh' ||
    normalized === 'zh-cn' ||
    normalized === 'zh-sg' ||
    normalized.startsWith('zh-hans') ||
    normalized.startsWith('zh-')
  ) {
    return 'zh-CN'
  }
  if (normalized === 'ja' || normalized.startsWith('ja-')) return 'ja-JP'
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en-US'
  return null
}

function browserLanguages(languages?: readonly string[]): readonly string[] {
  if (languages) return languages
  if (typeof navigator === 'undefined') return []
  return navigator.languages?.length
    ? navigator.languages
    : navigator.language
      ? [navigator.language]
      : []
}

export function resolveBrowserLocale(
  languages?: readonly string[],
): SupportedLocale {
  for (const language of browserLanguages(languages)) {
    const matched = matchLocale(language)
    if (matched) return matched
  }
  return DEFAULT_LOCALE
}

export function resolveLocale(
  preference: LocalePreference,
  languages?: readonly string[],
): SupportedLocale {
  return preference === 'system'
    ? resolveBrowserLocale(languages)
    : preference
}
