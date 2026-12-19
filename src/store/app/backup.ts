import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import { toast } from 'sonner'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { seedSitesForLocale } from '@/config/seed-sites'
import { currentLocale } from '@/lib/i18n/current'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import { applyBackup, applyFullProfile } from '@/lib/storage/backup'
import { clearAppDocuments } from '@/lib/storage/app-data'
import { localizeDynamicWallpapers, resetLocalData } from '@/lib/storage/storage'
import { clearDynamicWallpaperCache } from '@/lib/storage/dynamic-wallpaper-cache'
import { translateCurrent } from '@/lib/i18n/current'
import type {
  BackupFile,
  BoardData,
  BookmarkCategory,
  ProfilePayload,
  SearchEngine,
  Settings,
  SiteData,
  ToolsData,
} from '@/types'

interface BackupState {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
  board: BoardData
  tools: ToolsData
}

interface BackupSetters {
  setSettings: Dispatch<SetStateAction<Settings>>
  setSites: Dispatch<SetStateAction<SiteData>>
  setEngines: Dispatch<SetStateAction<SearchEngine[]>>
  setBoard: Dispatch<SetStateAction<BoardData>>
  setTools: Dispatch<SetStateAction<ToolsData>>
}

export function useBackupActions(
  stateRef: MutableRefObject<BackupState>,
  setters: BackupSetters,
  pausePersistenceRef?: MutableRefObject<boolean>,
) {
  const importBackup = useCallback((backup: BackupFile, mode: 'replace' | 'merge') => {
    const next = applyBackup(stateRef.current, backup, mode)
    if (mode === 'replace') {
      setters.setSettings(localizeDynamicWallpapers(next.settings))
    }
    setters.setSites(next.sites)
    setters.setEngines(next.engines)
    setters.setBoard(next.board)
    setters.setTools(next.tools)
  }, [stateRef, setters])

  const createBackup = useCallback(
    (): BackupFile => ({
      app: 'flyleaf',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      ...stateRef.current,
    }),
    [stateRef],
  )

  const replaceAllData = useCallback((data: ProfilePayload) => {
    const next = applyFullProfile(data)
    setters.setSettings(localizeDynamicWallpapers(next.settings))
    setters.setSites(next.sites)
    setters.setEngines(next.engines)
    setters.setBoard(next.board)
    setters.setTools(next.tools)
  }, [setters])

  const applyBookmarksOnly = useCallback((categories: BookmarkCategory[]) => {
    setters.setSites((current) => ({ ...current, categories }))
  }, [setters])

  const resetAll = useCallback(async () => {
    if (pausePersistenceRef) pausePersistenceRef.current = true
    const documentResult = await clearAppDocuments()
    if (!documentResult.ok) {
      if (pausePersistenceRef) pausePersistenceRef.current = false
      toast.error(translateCurrent('storage.clearFailed'))
      return
    }
    try {
      await clearDynamicWallpaperCache()
    } catch {
      toast.warning(translateCurrent('storage.cacheClearFailed'))
    }
    resetLocalData()
    setters.setSettings(DEFAULT_SETTINGS)
    setters.setSites(seedSitesForLocale(currentLocale()))
    setters.setEngines(BUILTIN_ENGINES.map((engine) => ({ ...engine })))
    setters.setBoard(emptyBoard())
    setters.setTools(emptyToolsData())
    window.setTimeout(() => window.location.reload(), 120)
  }, [pausePersistenceRef, setters])

  return {
    importBackup,
    createBackup,
    replaceAllData,
    applyBookmarksOnly,
    resetAll,
  }
}
