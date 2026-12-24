import type {
  BackgroundEffect,
  FavoriteWallpaper,
  SchemeMode,
  WallpaperFit,
  WallpaperState,
} from './wallpaper'
import type { FaviconSettings } from './favicon'
import type { WorkspaceShortcutSettings } from './shortcuts'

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
  showClockFullscreenShortcut?: boolean
}

export interface SearchSettings {
  openInNewTab: boolean
  engineId: string
  showEngineName?: boolean
}

export interface LayoutSettings {
  showNavOnHome: boolean
  showFrequent?: boolean
  showBoard?: boolean
  showBrand?: boolean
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
  cardOpacity?: number
  fit: WallpaperFit
  wallpaper: WallpaperState
  favorites: FavoriteWallpaper[]
  favicon?: FaviconSettings
  tabTitle?: string
}

export interface Settings {
  schemaVersion: 1
  clock: ClockSettings
  search: SearchSettings
  layout: LayoutSettings
  shortcuts?: WorkspaceShortcutSettings
  quote?: QuoteSettings
  appearance: AppearanceSettings
}
