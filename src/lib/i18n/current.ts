import type { SupportedLocale } from '@/types'
import { SOURCE_LOCALE } from './locales'
import zhCNMessages from './messages/zh-CN'
import {
  createI18nRuntime,
  type I18nRuntime,
  type WidgetMessageMap,
} from './runtime'
import { translateMessage } from './translate'
import type {
  MessageCatalog,
  MessageKey,
  TranslationParams,
} from './types'

let activeRuntime: I18nRuntime | null = null
const sourceRuntime = createI18nRuntime(
  SOURCE_LOCALE,
  zhCNMessages,
  {} as WidgetMessageMap,
)

export function setCurrentI18nRuntime(runtime: I18nRuntime) {
  activeRuntime = runtime
}

export function getCurrentI18nRuntime(): I18nRuntime {
  return activeRuntime ?? sourceRuntime
}

export function translateCurrent(
  key: MessageKey<MessageCatalog>,
  params?: TranslationParams,
): string {
  return getCurrentI18nRuntime().t(key, params)
}

export function translateCurrentMessage(
  key: string,
  params?: TranslationParams,
): string {
  return getCurrentI18nRuntime().t(
    key as MessageKey<MessageCatalog>,
    params,
  )
}

export function translateCurrentWidgetMessage(
  widgetId: string,
  key: string,
  params?: TranslationParams,
): string {
  const runtime = getCurrentI18nRuntime()
  const translated = translateMessage(
    runtime.widgetMessages[widgetId],
    key,
    runtime.locale,
    params,
  )
  if (translated !== key) return translated
  return runtime.t(key as MessageKey<MessageCatalog>, params)
}

export function currentLocale(): SupportedLocale {
  return getCurrentI18nRuntime().locale
}
