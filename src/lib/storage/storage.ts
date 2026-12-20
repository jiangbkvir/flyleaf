import {
  bingWallpapersSchema,
  boardDataSchema,
  enginesSchema,
  settingsSchema,
  siteDataSchema,
} from './schema'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { seedSitesForLocale } from '@/config/seed-sites'
import { findWallpaperItem } from '@/config/wallpapers'
import { reindexSiteData } from '@/lib/model/bookmarks/site-data'
import type {
  BingWallpaper,
  BoardData,
  SearchEngine,
  Settings,
  SiteData,
  SupportedLocale,
  WallpaperState,
} from '@/types'
import { COUNTDOWN_ITEMS_KEY } from '@/lib/model/widgets/countdown'
import { HOLIDAY_CACHE_KEY } from '@/lib/model/widgets/holiday'
import { TOOLS_LAYOUT_KEY } from '@/lib/model/tools/layout'
import {
  LEGACY_WEATHER_CITY_KEY,
  TOOLS_DATA_KEY,
} from '@/lib/model/tools/data'
import { isSupportedLocale } from '@/lib/i18n/locales'
import { currentLocale } from '@/lib/i18n/current'
import type { LegacyReadResult } from './legacy-read'

export const STORAGE_KEYS = {
  locale: 'flyleaf.v1.locale',
  settings: 'flyleaf.v1.settings',
  sites: 'flyleaf.v1.sites',
  engines: 'flyleaf.v1.engines',
  bing: 'flyleaf.v1.bing',
  board: 'flyleaf.v1.board',
  boardFallbackAt: 'flyleaf.v1.board.fallback-at',
  boardFallbackGeneration: 'flyleaf.v1.board.fallback-generation',
  toolsFallbackAt: `${TOOLS_DATA_KEY}-fallback-at`,
  toolsFallbackGeneration: `${TOOLS_DATA_KEY}-fallback-generation`,
  bingFallbackAt: 'flyleaf.v1.bing-fallback-at',
  bingFallbackGeneration: 'flyleaf.v1.bing-fallback-generation',
  boardPanel: 'flyleaf.v1.panel',
  todosView: 'flyleaf.v1.todos-view',
} as const

export type LegacyDocumentName = 'board' | 'tools' | 'bing'

const FALLBACK_AT_KEYS: Record<LegacyDocumentName, string> = {
  board: STORAGE_KEYS.boardFallbackAt,
  tools: STORAGE_KEYS.toolsFallbackAt,
  bing: STORAGE_KEYS.bingFallbackAt,
}

const FALLBACK_GENERATION_KEYS: Record<LegacyDocumentName, string> = {
  board: STORAGE_KEYS.boardFallbackGeneration,
  tools: STORAGE_KEYS.toolsFallbackGeneration,
  bing: STORAGE_KEYS.bingFallbackGeneration,
}

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function localizeWallpaper<T extends WallpaperState>(wallpaper: T): T {
  if (wallpaper.kind !== 'official' && wallpaper.kind !== 'dynamic') return wallpaper
  const local = findWallpaperItem(wallpaper.kind, wallpaper.id)
  if (!local) return wallpaper
  return { ...wallpaper, url: local.url, poster: local.poster }
}

export function localizeDynamicWallpapers(settings: Settings): Settings {
  return {
    ...settings,
    appearance: {
      ...settings.appearance,
      wallpaper: localizeWallpaper(settings.appearance.wallpaper),
      favorites: settings.appearance.favorites.map((favorite) => ({
        ...localizeWallpaper(favorite),
        savedAt: favorite.savedAt,
      })),
    },
  }
}

export function readSettings(): Settings {
  if (!canUseStorage()) return DEFAULT_SETTINGS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.settings)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = settingsSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return DEFAULT_SETTINGS
    return localizeDynamicWallpapers(parsed.data as Settings)
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function writeSettings(settings: Settings) {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings))
  } catch {
    // localStorage can be unavailable or full in private mode.
  }
}

export function readSites(): SiteData {
  const defaults = seedSitesForLocale(currentLocale())
  if (!canUseStorage()) return defaults
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.sites)
    if (!raw) return defaults
    const parsed = siteDataSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return defaults
    return reindexSiteData(parsed.data as SiteData)
  } catch {
    return defaults
  }
}

export function writeSites(sites: SiteData) {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(STORAGE_KEYS.sites, JSON.stringify(sites))
  } catch {
    // Keep the in-memory state usable when persistence fails.
  }
}

function mergeEngines(saved: SearchEngine[]): SearchEngine[] {
  const map = new Map(saved.map((engine) => [engine.id, engine]))
  const merged = BUILTIN_ENGINES.map((engine) => {
    const existing = map.get(engine.id)
    return existing ? { ...engine, enabled: existing.enabled, order: existing.order } : engine
  })
  const custom = saved.filter((engine) => !engine.builtin)
  return [...merged, ...custom].sort((a, b) => a.order - b.order)
}

export function readEngines(): SearchEngine[] {
  if (!canUseStorage()) return BUILTIN_ENGINES
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.engines)
    if (!raw) return BUILTIN_ENGINES
    const parsed = enginesSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return BUILTIN_ENGINES
    return mergeEngines(parsed.data as SearchEngine[])
  } catch {
    return BUILTIN_ENGINES
  }
}

export function writeEngines(engines: SearchEngine[]) {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(STORAGE_KEYS.engines, JSON.stringify(engines))
  } catch {
    // Keep the in-memory state usable when persistence fails.
  }
}

export function readLegacyBoard(): LegacyReadResult<BoardData> {
  if (!canUseStorage()) return { status: 'unavailable', data: null }
  let raw: string | null
  try {
    raw = window.localStorage.getItem(STORAGE_KEYS.board)
  } catch {
    return { status: 'unavailable', data: null }
  }
  if (raw === null) return { status: 'missing', data: null }
  try {
    const parsed = boardDataSchema.safeParse(JSON.parse(raw))
    return parsed.success
      ? { status: 'ok', data: parsed.data as BoardData }
      : { status: 'invalid', data: null }
  } catch {
    return { status: 'invalid', data: null }
  }
}

export function writeLegacyBoard(board: BoardData): boolean {
  if (!canUseStorage()) return false
  try {
    window.localStorage.setItem(STORAGE_KEYS.board, JSON.stringify(board))
    return true
  } catch {
    // The IndexedDB document is the primary copy.
    return false
  }
}

export function readDocumentFallbackAt(name: LegacyDocumentName): number {
  if (!canUseStorage()) return 0
  try {
    const value = Number(window.localStorage.getItem(FALLBACK_AT_KEYS[name]))
    return Number.isFinite(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}

export function readDocumentFallbackGeneration(
  name: LegacyDocumentName,
): number {
  if (!canUseStorage()) return 0
  try {
    const value = Number(
      window.localStorage.getItem(FALLBACK_GENERATION_KEYS[name]),
    )
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0
  } catch {
    return 0
  }
}

export function markDocumentFallback(
  name: LegacyDocumentName,
  at = Date.now(),
  generation = 0,
): boolean {
  if (!canUseStorage()) return false
  try {
    window.localStorage.setItem(FALLBACK_AT_KEYS[name], String(at))
    window.localStorage.setItem(
      FALLBACK_GENERATION_KEYS[name],
      String(Number.isFinite(generation) && generation > 0 ? Math.round(generation) : 0),
    )
    return true
  } catch {
    return false
  }
}

export function clearDocumentFallbackMark(name: LegacyDocumentName) {
  if (!canUseStorage()) return
  try {
    window.localStorage.removeItem(FALLBACK_AT_KEYS[name])
    window.localStorage.removeItem(FALLBACK_GENERATION_KEYS[name])
  } catch {
    // The document itself is already safely stored.
  }
}

export interface BingCache {
  fetchedAt: number
  locale?: SupportedLocale
  items: BingWallpaper[]
}

export function readLegacyBingCache(): BingCache | null {
  if (!canUseStorage()) return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.bing)
    if (!raw) return null
    const parsed = JSON.parse(raw) as BingCache
    const items = bingWallpapersSchema.safeParse(parsed.items)
    if (!items.success || typeof parsed.fetchedAt !== 'number') return null
    return {
      fetchedAt: parsed.fetchedAt,
      items: items.data,
      ...(isSupportedLocale(parsed.locale) ? { locale: parsed.locale } : {}),
    }
  } catch {
    return null
  }
}

export function writeLegacyBingCache(cache: BingCache) {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(STORAGE_KEYS.bing, JSON.stringify(cache))
  } catch {
    // Cache writes are best-effort.
  }
}

export function resetLocalData() {
  if (!canUseStorage()) return
  Object.values(STORAGE_KEYS).forEach((key) => {
    if (key !== STORAGE_KEYS.locale) window.localStorage.removeItem(key)
  })
  ;[
    TOOLS_DATA_KEY,
    TOOLS_LAYOUT_KEY,
    COUNTDOWN_ITEMS_KEY,
    LEGACY_WEATHER_CITY_KEY,
    HOLIDAY_CACHE_KEY,
  ].forEach((key) => window.localStorage.removeItem(key))
  try {
    const markerPrefix = 'flyleaf.v1.cloud.'
    const markerKeys = Array.from(
      { length: window.localStorage.length },
      (_, index) => window.localStorage.key(index),
    ).filter((key): key is string => Boolean(key?.startsWith(markerPrefix)))
    markerKeys.forEach((key) => window.localStorage.removeItem(key))
  } catch {
    // Reset still clears the primary local keys above.
  }
}
