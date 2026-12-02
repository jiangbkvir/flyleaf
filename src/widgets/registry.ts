import type { ToolCardConfig } from '@/types'
import type { ToolSize } from '@/lib/model/tools/layout'
import { WIDGET_CATEGORY_ORDER, type WidgetCategory, type WidgetDefinition } from './types'

type WidgetModule = {
  default?: WidgetDefinition
  widgets?: WidgetDefinition[]
}

const modules = import.meta.glob<WidgetModule>('./defs/*.tsx', { eager: true })

function collectWidgets(): WidgetDefinition[] {
  const definitions: WidgetDefinition[] = []
  Object.entries(modules).forEach(([path, module]) => {
    if (module.default) definitions.push(module.default)
    if (Array.isArray(module.widgets)) definitions.push(...module.widgets)
    if (!module.default && !Array.isArray(module.widgets)) {
      throw new Error(`[widget] ${path} 没有导出 default 或 widgets`)
    }
  })

  const seen = new Set<string>()
  definitions.forEach((definition) => {
    if (!definition.id || !definition.title) {
      throw new Error(`[widget] 组件缺少 id 或 title: ${definition.id || '(unknown)'}`)
    }
    if (seen.has(definition.id)) {
      throw new Error(`[widget] 组件 id 重复: ${definition.id}`)
    }
    seen.add(definition.id)
    if (definition.maxRows < definition.size.h) {
      throw new Error(`[widget] ${definition.id} 的 maxRows 小于默认高度`)
    }
  })

  return definitions.sort((a, b) => {
    const orderDiff = (a.order ?? 1000) - (b.order ?? 1000)
    if (orderDiff !== 0) return orderDiff
    return a.title.localeCompare(b.title, 'zh-CN')
  })
}

export const WIDGETS = collectWidgets()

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
