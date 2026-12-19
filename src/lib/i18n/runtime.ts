import type { SupportedLocale } from '@/types'
import { createFormatters, type I18nFormatters } from './format'
import {
  translateMessage,
} from './translate'
import type {
  MessageCatalog,
  MessageKey,
  MessageTree,
  TranslationParams,
} from './types'

export type WidgetMessageMap = Record<string, MessageTree>

export interface I18nRuntime extends I18nFormatters {
  locale: SupportedLocale
  messages: MessageCatalog
  widgetMessages: WidgetMessageMap
  t: (key: MessageKey<MessageCatalog>, params?: TranslationParams) => string
}

export function createI18nRuntime(
  locale: SupportedLocale,
  messages: MessageCatalog,
  widgetMessages: WidgetMessageMap = {},
): I18nRuntime {
  return {
    locale,
    messages,
    widgetMessages,
    ...createFormatters(locale),
    t: (key, params) =>
      translateMessage(
        messages as unknown as MessageTree,
        key,
        locale,
        params,
      ),
  }
}
