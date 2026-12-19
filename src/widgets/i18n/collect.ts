import type { MessageTree } from '@/lib/i18n'

export type WidgetLocaleModule = {
  default?: unknown
}

export type WidgetLocaleModules = Record<string, WidgetLocaleModule>

const WIDGET_LOCALE_PATH =
  /^\.\.\/components\/([^/]+)\/i18n\/([a-z]{2}-[A-Z]{2})\.ts$/

function isMessageTree(value: unknown): value is MessageTree {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function widgetLocalePath(
  widgetId: string,
  locale: string,
): string {
  return `../components/${widgetId}/i18n/${locale}.ts`
}

export function collectWidgetLocaleMessages(
  modules: WidgetLocaleModules,
  locale: string,
): Record<string, MessageTree> {
  const result: Record<string, MessageTree> = {}

  Object.entries(modules).forEach(([path, module]) => {
    const match = WIDGET_LOCALE_PATH.exec(path)
    if (!match || match[2] !== locale) return
    const widgetId = match[1]
    const messages = module.default
    if (!isMessageTree(messages)) {
      throw new Error(
        `[widget] ${path} 必须默认导出组件语言包对象`,
      )
    }
    result[widgetId] = messages
  })

  return result
}
