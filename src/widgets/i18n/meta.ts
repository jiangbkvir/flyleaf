import {
  translateMessage,
  useI18n,
  type I18nRuntime,
  type MessageKey,
  type MessageCatalog,
  type MessageTranslator,
  type MessageTree,
  type TranslationParams,
} from '@/lib/i18n'
import { useMemo } from 'react'
import type { WidgetCategory } from '../types'

export interface WidgetMeta {
  title: string
  description?: string
}

type MetaRuntime = Pick<I18nRuntime, 'locale' | 'widgetMessages'>

function readMessage(
  i18n: MetaRuntime,
  widgetId: string,
  key: string,
): string | null {
  const messages = i18n.widgetMessages[widgetId]
  if (!messages) return null
  const value = translateMessage(messages, key, i18n.locale)
  return value === key || !value.trim() ? null : value
}

export function widgetMeta(i18n: MetaRuntime, widgetId: string): WidgetMeta {
  const title = readMessage(i18n, widgetId, 'meta.title') ?? widgetId
  const description = readMessage(i18n, widgetId, 'meta.description')
  return description ? { title, description } : { title }
}

export function widgetTitle(i18n: MetaRuntime, widgetId: string): string {
  return widgetMeta(i18n, widgetId).title
}

export function useWidgetMeta(widgetId: string): WidgetMeta {
  const i18n = useI18n()
  return useMemo(() => widgetMeta(i18n, widgetId), [i18n, widgetId])
}

export function widgetCategoryLabel(
  i18n: Pick<I18nRuntime, 't'>,
  category: WidgetCategory = 'other',
): string {
  return i18n.t(`widgets.categories.${category}` as MessageKey<MessageCatalog>)
}

export function createMessageTranslator<T extends MessageTree>(
  t: (key: MessageKey<T>, params?: TranslationParams) => string,
): MessageTranslator {
  return (key, params) => t(key as MessageKey<T>, params)
}
