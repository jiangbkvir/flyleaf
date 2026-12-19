import type { ComponentType, LazyExoticComponent } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { ZodType } from 'zod'
import type { ToolSize } from '@/lib/model/tools/layout'

export type WidgetCategory =
  | 'news'
  | 'productivity'
  | 'life'
  | 'tools'
  | 'other'

export type WidgetFullscreenPresentation = 'card' | 'immersive'

export const WIDGET_CATEGORY_ORDER: WidgetCategory[] = [
  'news',
  'productivity',
  'life',
  'tools',
  'other',
]

export interface WidgetDefinition {
  id: string
  icon: LucideIcon
  category?: WidgetCategory
  /** 排序值，越小越靠前；未设置时排在末尾。 */
  order?: number
  /** 新建页面时是否自动放入；默认 false，只有内置常用组件为 true。 */
  autoAdd?: boolean
  size: ToolSize
  maxRows: number
  fillHeight?: boolean
  /** 全屏展示方式；默认沿用带标题栏的卡片全屏。 */
  fullscreenPresentation?: WidgetFullscreenPresentation
  /** 组件数据版本，配合 migrate 使用，默认 1。 */
  version?: number
  createData?: () => Record<string, unknown>
  dataSchema?: ZodType
  migrate?: (data: Record<string, unknown>, fromVersion: number) => Record<string, unknown>
  Body: ComponentType | LazyExoticComponent<ComponentType>
  Settings?: ComponentType
}
