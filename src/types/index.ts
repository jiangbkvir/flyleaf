export type WallpaperKind =
  | 'official'
  | 'bing'
  | 'dynamic'
  | 'color'
  | 'custom-image'
  | 'custom-video'

export type SchemeMode = 'auto' | 'light' | 'dark'
export type BackgroundEffect = 'none' | 'soft' | 'aurora' | 'dusk' | 'diffuse' | 'paper'
export type WallpaperFit = 'cover' | 'contain'

export interface WallpaperState {
  kind: WallpaperKind
  id: string
  url?: string
  poster?: string
  color?: string
  title?: string
}

export interface FavoriteWallpaper extends WallpaperState {
  savedAt: number
}

export type ClockDateFormat = 'monthDay' | 'cn' | 'dash' | 'slash' | 'compact'
export type ClockTemplate = 'plain' | 'card'

export interface ClockSettings {
  showTime: boolean
  showDate: boolean
  showSeconds: boolean
  showWeekday: boolean
  hour12: boolean
  dateFormat?: ClockDateFormat
  showLunar?: boolean
  template?: ClockTemplate
}

export interface SearchSettings {
  openInNewTab: boolean
  engineId: string
  showEngineName?: boolean
}

export interface LayoutSettings {
  showNavOnHome: boolean
  showFrequent?: boolean
}

export interface QuoteSettings {
  showInSearch: boolean
  api: string
}

export interface AppearanceSettings {
  scheme: SchemeMode
  accent: string
  effect: BackgroundEffect
  overlayOpacity: number
  blur: number
  fit: WallpaperFit
  wallpaper: WallpaperState
  favorites: FavoriteWallpaper[]
}

export interface Settings {
  schemaVersion: 1
  clock: ClockSettings
  search: SearchSettings
  layout: LayoutSettings
  quote?: QuoteSettings
  appearance: AppearanceSettings
}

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

export interface BingWallpaper {
  id: string
  url: string
  title: string
  copyright: string
  date: string
}

export interface WallpaperItem {
  key: string
  kind: WallpaperKind
  id: string
  title: string
  subtitle?: string
  url?: string
  poster?: string
  color?: string
  tag?: string
}

export interface WallpaperTheme {
  id: BackgroundEffect
  name: string
  description: string
  gradient: string
}

export interface BackupFile {
  app: 'flyleaf'
  schemaVersion: 1
  exportedAt: string
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
}

export interface CloudUser {
  id: string
  email: string
  displayName: string
  createdAt: number
}

export interface ProfileMeta {
  slug: string
  isPublic: boolean
  version: number
  updatedAt: number
}

export interface ProfilePayload {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
}

export interface CloudProfile {
  meta: ProfileMeta
  data: ProfilePayload
}

export interface PublicProfile {
  displayName: string
  slug: string
  updatedAt: number
  data: ProfilePayload
}
