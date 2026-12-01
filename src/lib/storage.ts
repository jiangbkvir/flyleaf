import { bingWallpapersSchema, enginesSchema, settingsSchema, siteDataSchema } from './schema'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { findWallpaperItem } from '@/config/wallpapers'
import { reindexSiteData } from '@/lib/site-data'
import type {
  BingWallpaper,
  SearchEngine,
  Settings,
  SiteData,
  WallpaperState,
} from '@/types'

export const STORAGE_KEYS = {
  settings: 'flyleaf.v1.settings',
  sites: 'flyleaf.v1.sites',
  engines: 'flyleaf.v1.engines',
  bing: 'flyleaf.v1.bing',
} as const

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
  window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings))
}

export function readSites(): SiteData {
  if (!canUseStorage()) return SEED_SITES
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.sites)
    if (!raw) return SEED_SITES
    const parsed = siteDataSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return SEED_SITES
    return reindexSiteData(parsed.data as SiteData)
  } catch {
    return SEED_SITES
  }
}

export function writeSites(sites: SiteData) {
  if (!canUseStorage()) return
  window.localStorage.setItem(STORAGE_KEYS.sites, JSON.stringify(sites))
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
  window.localStorage.setItem(STORAGE_KEYS.engines, JSON.stringify(engines))
}

export interface BingCache {
  fetchedAt: number
  items: BingWallpaper[]
}

export function readBingCache(): BingCache | null {
  if (!canUseStorage()) return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.bing)
    if (!raw) return null
    const parsed = JSON.parse(raw) as BingCache
    const items = bingWallpapersSchema.safeParse(parsed.items)
    if (!items.success || typeof parsed.fetchedAt !== 'number') return null
    return { fetchedAt: parsed.fetchedAt, items: items.data }
  } catch {
    return null
  }
}

export function writeBingCache(cache: BingCache) {
  if (!canUseStorage()) return
  window.localStorage.setItem(STORAGE_KEYS.bing, JSON.stringify(cache))
}

export function resetLocalData() {
  if (!canUseStorage()) return
  Object.values(STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key))
}
