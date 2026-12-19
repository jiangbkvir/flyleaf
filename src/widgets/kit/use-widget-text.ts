import { useMemo } from 'react'
import {
  translateMessage,
  useI18n,
  type MessageCatalog,
  type MessageKey,
  type MessageTranslator,
} from '@/lib/i18n'

export function useWidgetText(widgetId?: string): MessageTranslator {
  const i18n = useI18n()

  return useMemo(() => {
    const pack = widgetId ? i18n.widgetMessages[widgetId] : undefined
    return (key, params) => {
      if (pack) {
        const translated = translateMessage(pack, key, i18n.locale, params)
        if (translated !== key) return translated
      }
      return i18n.t(key as MessageKey<MessageCatalog>, params)
    }
  }, [i18n, widgetId])
}
