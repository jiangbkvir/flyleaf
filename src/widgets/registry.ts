import type { ToolCardConfig } from '@/types'
import type { ToolSize } from '@/lib/model/tools/layout'
import { WIDGET_CATEGORY_ORDER, type WidgetCategory, type WidgetDefinition } from './types'
import { validateWidgetDefinition } from './validate-widget'

export type WidgetConfigModule = {
  default?: unknown
  widgets?: unknown
}

const modules = import.meta.glob<WidgetConfigModule>(
  './components/*/widget.config.ts',
  { eager: true },
)

export function widgetFolderFromConfigPath(path: string): string {
  const match = /^\.\/components\/([^/]+)\/widget\.config\.ts$/.exec(path)
  if (!match) {
    throw new Error(`[widget] 配置文件必须位于 components/<id>/widget.config.ts: ${path}`)
  }
  return match[1]
}

export function collectWidgetDefinitions(
  modules: Record<string, WidgetConfigModule>,
): WidgetDefinition[] {
  const definitions: WidgetDefinition[] = []
  Object.entries(modules).forEach(([path, module]) => {
    const folder = widgetFolderFromConfigPath(path)
    if (module.widgets !== undefined) {
      throw new Error(
        `[widget] ${path} 不允许导出 widgets 数组，请拆成 components/<id>/widget.config.ts`,
      )
    }
    if (!module.default) {
      throw new Error(`[widget] ${path} 必须默认导出 defineWidget(...)`)
    }
    const definition = module.default
    validateWidgetDefinition(definition, path)
    if (definition.id !== folder) {
      throw new Error(
        `[widget] ${path} 的 id "${definition.id}" 必须与文件夹名 "${folder}" 一致`,
      )
    }
    definitions.push(definition)
  })

  const seen = new Set<string>()
  definitions.forEach((definition) => {
    if (seen.has(definition.id)) {
      throw new Error(`[widget] 组件 id 重复: ${definition.id}`)
    }
    seen.add(definition.id)
  })

  return definitions.sort((a, b) => {
    const orderDiff = (a.order ?? 1000) - (b.order ?? 1000)
    if (orderDiff !== 0) return orderDiff
    return a.title.localeCompare(b.title, 'zh-CN')
  })
}

export const WIDGETS = collectWidgetDefinitions(modules)

export const WIDGET_BY_ID = new Map(WIDGETS.map((definition) => [definition.id, definition]))

export const WIDGET_IDS = WIDGETS.map((definition) => definition.id)

export const AUTO_ADD_WIDGET_IDS = WIDGETS.filter(
  (definition) => definition.autoAdd === true,
).map((definition) => definition.id)

export const DEFAULT_WIDGET_SIZES = Object.fromEntries(
  WIDGETS.map((definition) => [definition.id, definition.size]),
) as Record<string, ToolSize>

export interface WidgetGroup {
  category: WidgetCategory
  widgets: WidgetDefinition[]
}

export const WIDGET_GROUPS: WidgetGroup[] = WIDGET_CATEGORY_ORDER.map((category) => ({
  category,
  widgets: WIDGETS.filter((definition) => (definition.category ?? '其他') === category),
})).filter((group) => group.widgets.length > 0)

export function getWidget(id: string): WidgetDefinition | undefined {
  return WIDGET_BY_ID.get(id)
}

export function normalizeWidgetConfig(
  config: ToolCardConfig,
  definition: WidgetDefinition | undefined = getWidget(config.type),
): ToolCardConfig {
  if (!definition) return config

  const version = definition.version ?? 1
  let data = config.data ?? {}
  const fromVersion = config.v ?? 1

  if (definition.migrate && fromVersion < version) {
    try {
      data = definition.migrate({ ...data }, fromVersion)
    } catch (error) {
      console.warn(`[widget] ${config.type} 数据迁移失败`, error)
      data = definition.createData?.() ?? {}
    }
  }

  if (definition.dataSchema) {
    const parsed = definition.dataSchema.safeParse(data)
    if (parsed.success) {
      data = parsed.data as Record<string, unknown>
    } else {
      console.warn(`[widget] ${config.type} 数据无效，已回退默认值`, parsed.error)
      data = definition.createData?.() ?? {}
    }
  }

  const next: ToolCardConfig = {
    ...config,
    type: definition.id,
    data,
    v: version,
  }

  return JSON.stringify(next) === JSON.stringify(config) ? config : next
}
