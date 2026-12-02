import { useCallback, type Dispatch, type SetStateAction } from 'react'
import { DEFAULT_QUOTE_API } from '@/lib/api/quote'
import type {
  AppearanceSettings,
  QuoteSettings,
  Settings,
  WallpaperState,
} from '@/types'

export function useSettingsSlice(setSettingsState: Dispatch<SetStateAction<Settings>>) {
  const setSettings = useCallback(
    (updater: Settings | ((current: Settings) => Settings)) => {
      setSettingsState((current) =>
        typeof updater === 'function' ? updater(current) : updater,
      )
    },
    [setSettingsState],
  )

  const updateClock = useCallback(
    (patch: Partial<Settings['clock']>) => {
      setSettingsState((current) => ({
        ...current,
        clock: { ...current.clock, ...patch },
      }))
    },
    [setSettingsState],
  )

  const updateSearch = useCallback((patch: Partial<Settings['search']>) => {
    setSettingsState((current) => ({
      ...current,
      search: { ...current.search, ...patch },
    }))
  }, [setSettingsState])

  const updateLayout = useCallback((patch: Partial<Settings['layout']>) => {
    setSettingsState((current) => ({
      ...current,
      layout: { ...current.layout, ...patch },
    }))
  }, [setSettingsState])

  const updateQuote = useCallback((patch: Partial<QuoteSettings>) => {
    setSettingsState((current) => ({
      ...current,
      quote: {
        showInSearch: true,
        api: DEFAULT_QUOTE_API,
        ...current.quote,
        ...patch,
      },
    }))
  }, [setSettingsState])

  const updateAppearance = useCallback((patch: Partial<AppearanceSettings>) => {
    setSettingsState((current) => ({
      ...current,
      appearance: { ...current.appearance, ...patch },
    }))
  }, [setSettingsState])

  const applyWallpaper = useCallback((wallpaper: WallpaperState) => {
    setSettingsState((current) => ({
      ...current,
      appearance: {
        ...current.appearance,
        wallpaper,
      },
    }))
  }, [setSettingsState])

  const toggleFavoriteWallpaper = useCallback((wallpaper: WallpaperState) => {
    setSettingsState((current) => {
      const exists = current.appearance.favorites.some(
        (item) => item.id === wallpaper.id && item.kind === wallpaper.kind,
      )
      const favorites = exists
        ? current.appearance.favorites.filter(
            (item) => !(item.id === wallpaper.id && item.kind === wallpaper.kind),
          )
        : [...current.appearance.favorites, { ...wallpaper, savedAt: Date.now() }]
      return {
        ...current,
        appearance: { ...current.appearance, favorites },
      }
    })
  }, [setSettingsState])

  return {
    setSettings,
    updateClock,
    updateSearch,
    updateLayout,
    updateQuote,
    updateAppearance,
    applyWallpaper,
    toggleFavoriteWallpaper,
  }
}
