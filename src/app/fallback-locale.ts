import zhCNMessages from '@/lib/i18n/messages/zh-CN'
import type { LocaleBundle } from '@/lib/i18n'
import widgetMessages from '@/widgets/i18n/zh-CN'

export const FALLBACK_LOCALE = 'zh-CN' as const

export const FALLBACK_LOCALE_BUNDLE: LocaleBundle = {
  messages: zhCNMessages,
  widgetMessages,
}
