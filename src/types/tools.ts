export interface ToolLayoutItem {
  i: string
  x: number
  y: number
  w: number
  h: number
  children?: string[]
  activeId?: string
}

export interface ToolPageData {
  id: string
  title?: string
  layout: ToolLayoutItem[]
  hidden: string[]
}

export interface ToolCardConfig {
  type: string
  name?: string
  data: Record<string, unknown>
  /** 小组件数据版本，用于组件升级时迁移；旧数据缺省按 1 处理。 */
  v?: number
}

export interface ToolsData {
  schemaVersion: 1
  pages: ToolPageData[]
  activePageId: string
  cards: Record<string, ToolCardConfig>
}
