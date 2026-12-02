export interface LinkItem {
  id: string
  title: string
  url: string
  icon?: string
  description?: string
  order: number
  visible: boolean
  visits?: number
  lastVisitedAt?: number
}

export interface BookmarkGroup {
  id: string
  name: string
  order: number
  visible: boolean
  links: LinkItem[]
}

export interface BookmarkCategory {
  id: string
  name: string
  order: number
  visible: boolean
  groups: BookmarkGroup[]
}

export interface SiteData {
  schemaVersion: 1
  categories: BookmarkCategory[]
}

export type SearchEngineCategory =
  | '搜索'
  | 'AI'
  | '社区'
  | '影音'
  | '购物'
  | '生活'
  | '工具'
  | '图片'

export interface SearchEngine {
  id: string
  name: string
  category: SearchEngineCategory
  urlTemplate: string
  host?: string
  color?: string
  builtin: boolean
  enabled: boolean
  order: number
}
