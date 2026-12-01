import type { BackupFile, SearchEngine, Settings, SiteData } from '@/types'
import { reindexCategories } from './site-data'

export interface BackupState {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
}

export function mergeBackupSites(current: SiteData, incoming: SiteData): SiteData {
  const categoryMap = new Map(current.categories.map((category) => [category.id, category]))
  incoming.categories.forEach((category) => {
    if (!categoryMap.has(category.id)) categoryMap.set(category.id, category)
  })
  return {
    schemaVersion: 1,
    categories: reindexCategories([...categoryMap.values()]),
  }
}

export function mergeBackupEngines(
  current: SearchEngine[],
  incoming: SearchEngine[],
): SearchEngine[] {
  const engineMap = new Map(current.map((engine) => [engine.id, engine]))
  incoming.forEach((engine) => {
    if (!engineMap.has(engine.id)) engineMap.set(engine.id, engine)
  })
  return [...engineMap.values()].map((engine, order) => ({ ...engine, order }))
}

export function applyBackup(
  current: BackupState,
  backup: BackupFile,
  mode: 'replace' | 'merge',
): BackupState {
  if (mode === 'replace') {
    return {
      settings: backup.settings,
      sites: backup.sites,
      engines: backup.engines,
    }
  }
  return {
    settings: current.settings,
    sites: mergeBackupSites(current.sites, backup.sites),
    engines: mergeBackupEngines(current.engines, backup.engines),
  }
}
