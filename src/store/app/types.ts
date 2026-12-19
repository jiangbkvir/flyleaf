import { createContext } from 'react'
import type {
  AppearanceSettings,
  BackupFile,
  BoardData,
  BookmarkCategory,
  LinkItem,
  ProfilePayload,
  QuoteSettings,
  SearchEngine,
  Settings,
  SiteData,
  ToolsData,
  WallpaperState,
} from '@/types'

export interface LinkInput {
  title: string
  url: string
  icon?: string
  description?: string
}

export interface AppContextValue {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
  board: BoardData
  tools: ToolsData
  dataReady: boolean
  activeEngine: SearchEngine | undefined
  visibleEngines: SearchEngine[]
  visibleCategories: BookmarkCategory[]
  setSettings: (updater: Settings | ((current: Settings) => Settings)) => void
  setTools: (updater: ToolsData | ((current: ToolsData) => ToolsData)) => void
  updateToolCard: (
    instanceId: string,
    type: string,
    patch: Record<string, unknown>,
  ) => void
  replaceToolCard: (
    instanceId: string,
    type: string,
    data: Record<string, unknown>,
  ) => void
  duplicateToolCard: (sourceId: string, targetId: string) => void
  removeToolCard: (instanceId: string) => void
  updateClock: (patch: Partial<Settings['clock']>) => void
  updateSearch: (patch: Partial<Settings['search']>) => void
  updateLayout: (patch: Partial<Settings['layout']>) => void
  updateQuote: (patch: Partial<QuoteSettings>) => void
  updateAppearance: (patch: Partial<AppearanceSettings>) => void
  applyWallpaper: (wallpaper: WallpaperState) => void
  toggleFavoriteWallpaper: (wallpaper: WallpaperState) => void
  addCategory: (name: string) => void
  renameCategory: (id: string, name: string) => void
  deleteCategory: (id: string) => void
  toggleCategory: (id: string) => void
  moveCategory: (id: string, toIndex: number) => void
  restoreDefaultCategories: () => void
  addGroup: (categoryId: string, name: string) => void
  renameGroup: (groupId: string, name: string) => void
  deleteGroup: (groupId: string) => void
  toggleGroup: (groupId: string) => void
  moveGroup: (groupId: string, toCategoryId: string, toIndex: number) => void
  addLink: (groupId: string, input: LinkInput) => void
  updateLink: (linkId: string, patch: Partial<LinkInput>) => void
  recordLinkVisit: (link: Pick<LinkItem, 'id' | 'url'>) => void
  deleteLink: (linkId: string) => void
  toggleLink: (linkId: string) => void
  moveLink: (linkId: string, toGroupId: string, toIndex: number) => void
  addMemo: (content?: string) => string
  updateMemo: (id: string, content: string) => void
  deleteMemo: (id: string) => void
  moveMemo: (id: string, toIndex: number) => void
  addTodo: (text: string) => void
  toggleTodo: (id: string) => void
  updateTodoText: (id: string, text: string) => void
  deleteTodo: (id: string) => void
  moveTodo: (id: string, toIndex: number) => void
  clearCompletedTodos: () => void
  addEngine: (input: Pick<SearchEngine, 'name' | 'category' | 'urlTemplate' | 'host'>) => void
  updateEngine: (id: string, patch: Partial<SearchEngine>) => void
  deleteEngine: (id: string) => void
  toggleEngine: (id: string) => void
  moveEngine: (id: string, toIndex: number) => void
  restoreEngines: () => void
  importBackup: (backup: BackupFile, mode: 'replace' | 'merge') => void
  createBackup: () => BackupFile
  replaceAllData: (data: ProfilePayload) => void
  applyBookmarksOnly: (categories: BookmarkCategory[]) => void
  resetAll: () => Promise<void>
}

export const AppContext = createContext<AppContextValue | null>(null)
