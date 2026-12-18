import type {
  BackupFile,
  BoardData,
  ProfilePayload,
  SearchEngine,
  Settings,
  SiteData,
  ToolsData,
} from '@/types'
import { emptyBoard } from '@/lib/model/board/board'
import { reindexCategories } from '@/lib/model/bookmarks/site-data'
import { emptyToolsData } from '@/lib/model/tools/data'

export interface BackupState {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
  board: BoardData
  tools: ToolsData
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

export function mergeToolsData(current: ToolsData, incoming: ToolsData): ToolsData {
  const pageMap = new Map(current.pages.map((page) => [page.id, page]))
  incoming.pages.forEach((page) => {
    if (pageMap.has(page.id)) return
    pageMap.set(page.id, {
      ...page,
      layout: page.layout.map((item) => ({ ...item })),
      hidden: [...page.hidden],
    })
  })
  const pages = [...pageMap.values()]
  return {
    schemaVersion: 1,
    pages,
    activePageId: pages.some((page) => page.id === current.activePageId)
      ? current.activePageId
      : incoming.activePageId && pages.some((page) => page.id === incoming.activePageId)
        ? incoming.activePageId
        : pages[0]?.id ?? '',
    cards: { ...incoming.cards, ...current.cards },
  }
}

export function applyFullProfile(data: ProfilePayload): BackupState {
  return {
    settings: data.settings,
    sites: data.sites,
    engines: data.engines,
    board: data.board ?? emptyBoard(),
    tools: data.tools ?? emptyToolsData(),
  }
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
      board: backup.board ?? emptyBoard(),
      tools: backup.tools ?? current.tools,
    }
  }
  return {
    settings: current.settings,
    sites: mergeBackupSites(current.sites, backup.sites),
    engines: mergeBackupEngines(current.engines, backup.engines),
    board: current.board,
    tools: backup.tools ? mergeToolsData(current.tools, backup.tools) : current.tools,
  }
}
