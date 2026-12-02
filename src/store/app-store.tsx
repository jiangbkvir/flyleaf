import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import type {
  AppearanceSettings,
  BackupFile,
  BoardData,
  BookmarkCategory,
  BookmarkGroup,
  LinkItem,
  ProfilePayload,
  QuoteSettings,
  SearchEngine,
  Settings,
  SiteData,
  ToolCardConfig,
  ToolsData,
  WallpaperState,
} from '@/types'
import { applyBackup } from '@/lib/backup'
import { applyLinkPatch, recordLinkVisitInSites } from '@/lib/frequent-links'
import { DEFAULT_QUOTE_API } from '@/lib/quote'
import { reindexCategories } from '@/lib/site-data'
import {
  addMemo as addMemoToBoard,
  addTodo as addTodoToBoard,
  clearCompletedTodos as clearCompletedTodosFromBoard,
  deleteMemo as deleteMemoFromBoard,
  deleteTodo as deleteTodoFromBoard,
  emptyBoard,
  moveMemo as moveMemoInBoard,
  moveTodo as moveTodoInBoard,
  toggleTodo as toggleTodoInBoard,
  updateMemo as updateMemoInBoard,
  updateTodoText as updateTodoTextInBoard,
} from '@/lib/board'
import { createId } from '@/lib/utils'
import {
  STORAGE_KEYS,
  localizeDynamicWallpapers,
  readBoard,
  readEngines,
  readSettings,
  readSites,
  resetLocalData,
  writeBoard,
  writeEngines,
  writeSettings,
  writeSites,
} from '@/lib/storage'
import {
  TOOLS_DATA_KEY,
  emptyToolsData,
  readToolsData,
  writeToolsData,
} from '@/features/tools/tool-data'

interface LinkInput {
  title: string
  url: string
  icon?: string
  description?: string
}

interface AppContextValue {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
  board: BoardData
  tools: ToolsData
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
  resetAll: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

function mapGroups(
  sites: SiteData,
  mapper: (group: BookmarkGroup, category: BookmarkCategory) => BookmarkGroup,
): SiteData {
  return {
    ...sites,
    categories: reindexCategories(
      sites.categories.map((category) => ({
        ...category,
        groups: category.groups.map((group) => mapper(group, category)),
      })),
    ),
  }
}

export function AppProvider({
  children,
  initialData,
  persist = true,
}: {
  children: ReactNode
  initialData?: ProfilePayload
  persist?: boolean
}) {
  const [settings, setSettingsState] = useState<Settings>(
    () => initialData?.settings ?? readSettings(),
  )
  const [sites, setSitesState] = useState<SiteData>(
    () => initialData?.sites ?? readSites(),
  )
  const [engines, setEnginesState] = useState<SearchEngine[]>(
    () => initialData?.engines ?? readEngines(),
  )
  const [board, setBoardState] = useState<BoardData>(
    () => initialData?.board ?? readBoard(),
  )
  const [tools, setToolsState] = useState<ToolsData>(
    () => initialData?.tools ?? readToolsData(),
  )
  const backupStateRef = useRef({ settings, sites, engines, board, tools })
  backupStateRef.current = { settings, sites, engines, board, tools }
  const skipWrite = useRef({
    settings: Boolean(initialData),
    sites: Boolean(initialData),
    engines: Boolean(initialData),
    board: Boolean(initialData),
    tools: Boolean(initialData),
  })

  useEffect(() => {
    if (!persist) return
    if (skipWrite.current.settings) {
      skipWrite.current.settings = false
      return
    }
    writeSettings(settings)
  }, [settings, persist])

  useEffect(() => {
    if (!persist) return
    if (skipWrite.current.sites) {
      skipWrite.current.sites = false
      return
    }
    writeSites(sites)
  }, [sites, persist])

  useEffect(() => {
    if (!persist) return
    if (skipWrite.current.engines) {
      skipWrite.current.engines = false
      return
    }
    writeEngines(engines)
  }, [engines, persist])

  useEffect(() => {
    if (!persist) return
    if (skipWrite.current.board) {
      skipWrite.current.board = false
      return
    }
    writeBoard(board)
  }, [board, persist])

  useEffect(() => {
    if (!persist) return
    if (skipWrite.current.tools) {
      skipWrite.current.tools = false
      return
    }
    writeToolsData(tools)
  }, [tools, persist])

  useEffect(() => {
    if (!persist) return
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return
      if (event.key === STORAGE_KEYS.settings) {
        skipWrite.current.settings = true
        setSettingsState(readSettings())
      }
      if (event.key === STORAGE_KEYS.sites) {
        skipWrite.current.sites = true
        setSitesState(readSites())
      }
      if (event.key === STORAGE_KEYS.engines) {
        skipWrite.current.engines = true
        setEnginesState(readEngines())
      }
      if (event.key === STORAGE_KEYS.board) {
        skipWrite.current.board = true
        setBoardState(readBoard())
      }
      if (event.key === TOOLS_DATA_KEY) {
        skipWrite.current.tools = true
        setToolsState(readToolsData())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [persist])

  const setSettings = useCallback((updater: Settings | ((current: Settings) => Settings)) => {
    setSettingsState((current) =>
      typeof updater === 'function' ? updater(current) : updater,
    )
  }, [])

  const setTools = useCallback((updater: ToolsData | ((current: ToolsData) => ToolsData)) => {
    setToolsState((current) =>
      typeof updater === 'function' ? updater(current) : updater,
    )
  }, [])

  const updateToolCard = useCallback(
    (instanceId: string, type: string, patch: Record<string, unknown>) => {
      setToolsState((current) => {
        const existing = current.cards[instanceId]
        const config: ToolCardConfig = {
          type,
          data: { ...(existing?.type === type ? existing.data : {}), ...patch },
        }
        return {
          ...current,
          cards: { ...current.cards, [instanceId]: config },
        }
      })
    },
    [],
  )

  const replaceToolCard = useCallback(
    (instanceId: string, type: string, data: Record<string, unknown>) => {
      setToolsState((current) => ({
        ...current,
        cards: {
          ...current.cards,
          [instanceId]: { type, data: { ...data } },
        },
      }))
    },
    [],
  )

  const duplicateToolCard = useCallback((sourceId: string, targetId: string) => {
    setToolsState((current) => {
      const source = current.cards[sourceId]
      if (!source) return current
      return {
        ...current,
        cards: {
          ...current.cards,
          [targetId]: {
            type: source.type,
            data: JSON.parse(JSON.stringify(source.data)) as Record<string, unknown>,
          },
        },
      }
    })
  }, [])

  const removeToolCard = useCallback((instanceId: string) => {
    setToolsState((current) => {
      if (!current.cards[instanceId]) return current
      const cards = { ...current.cards }
      delete cards[instanceId]
      return { ...current, cards }
    })
  }, [])

  const updateClock = useCallback(
    (patch: Partial<Settings['clock']>) => {
      setSettingsState((current) => ({
        ...current,
        clock: { ...current.clock, ...patch },
      }))
    },
    [],
  )

  const updateSearch = useCallback((patch: Partial<Settings['search']>) => {
    setSettingsState((current) => ({
      ...current,
      search: { ...current.search, ...patch },
    }))
  }, [])

  const updateLayout = useCallback((patch: Partial<Settings['layout']>) => {
    setSettingsState((current) => ({
      ...current,
      layout: { ...current.layout, ...patch },
    }))
  }, [])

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
  }, [])

  const updateAppearance = useCallback((patch: Partial<AppearanceSettings>) => {
    setSettingsState((current) => ({
      ...current,
      appearance: { ...current.appearance, ...patch },
    }))
  }, [])

  const applyWallpaper = useCallback((wallpaper: WallpaperState) => {
    setSettingsState((current) => ({
      ...current,
      appearance: {
        ...current.appearance,
        wallpaper,
      },
    }))
  }, [])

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
  }, [])

  const addCategory = useCallback((name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSitesState((current) => ({
      ...current,
      categories: reindexCategories([
        ...current.categories,
        {
          id: createId('cat'),
          name: trimmed,
          order: current.categories.length,
          visible: true,
          groups: [],
        },
      ]),
    }))
  }, [])

  const renameCategory = useCallback((id: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSitesState((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === id ? { ...category, name: trimmed } : category,
      ),
    }))
  }, [])

  const deleteCategory = useCallback((id: string) => {
    setSitesState((current) => ({
      ...current,
      categories: reindexCategories(
        current.categories.filter((category) => category.id !== id),
      ),
    }))
  }, [])

  const toggleCategory = useCallback((id: string) => {
    setSitesState((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === id ? { ...category, visible: !category.visible } : category,
      ),
    }))
  }, [])

  const moveCategory = useCallback((id: string, toIndex: number) => {
    setSitesState((current) => {
      const index = current.categories.findIndex((category) => category.id === id)
      if (index < 0) return current
      const next = [...current.categories]
      const [moved] = next.splice(index, 1)
      next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, moved)
      return { ...current, categories: reindexCategories(next) }
    })
  }, [])

  const restoreDefaultCategories = useCallback(() => {
    setSitesState((current) => {
      const existing = new Set(current.categories.map((category) => category.id))
      const missing = SEED_SITES.categories.filter((category) => !existing.has(category.id))
      if (missing.length === 0) return current
      return {
        ...current,
        categories: reindexCategories([...current.categories, ...missing]),
      }
    })
  }, [])

  const addGroup = useCallback((categoryId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSitesState((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              groups: [
                ...category.groups,
                {
                  id: createId('grp'),
                  name: trimmed,
                  order: category.groups.length,
                  visible: true,
                  links: [],
                },
              ],
            }
          : category,
      ),
    }))
  }, [])

  const renameGroup = useCallback((groupId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSitesState((current) =>
      mapGroups(current, (group) => (group.id === groupId ? { ...group, name: trimmed } : group)),
    )
  }, [])

  const deleteGroup = useCallback((groupId: string) => {
    setSitesState((current) => ({
      ...current,
      categories: reindexCategories(
        current.categories.map((category) => ({
          ...category,
          groups: category.groups.filter((group) => group.id !== groupId),
        })),
      ),
    }))
  }, [])

  const toggleGroup = useCallback((groupId: string) => {
    setSitesState((current) =>
      mapGroups(current, (group) =>
        group.id === groupId ? { ...group, visible: !group.visible } : group,
      ),
    )
  }, [])

  const moveGroup = useCallback((groupId: string, toCategoryId: string, toIndex: number) => {
    setSitesState((current) => {
      let moving: BookmarkGroup | null = null
      const stripped = current.categories.map((category) => {
        const found = category.groups.find((group) => group.id === groupId)
        if (found) moving = found
        return {
          ...category,
          groups: category.groups.filter((group) => group.id !== groupId),
        }
      })
      if (!moving) return current
      const target = stripped.find((category) => category.id === toCategoryId)
      if (!target) return current
      target.groups.splice(Math.max(0, Math.min(toIndex, target.groups.length)), 0, moving)
      return { ...current, categories: reindexCategories(stripped) }
    })
  }, [])

  const addLink = useCallback((groupId: string, input: LinkInput) => {
    const title = input.title.trim()
    const url = input.url.trim()
    if (!title || !url) return
    setSitesState((current) =>
      mapGroups(current, (group) =>
        group.id === groupId
          ? {
              ...group,
              links: [
                ...group.links,
                {
                  id: createId('link'),
                  title,
                  url,
                  icon: input.icon?.trim() || undefined,
                  description: input.description?.trim() || undefined,
                  order: group.links.length,
                  visible: true,
                },
              ],
            }
          : group,
      ),
    )
  }, [])

  const updateLink = useCallback((linkId: string, patch: Partial<LinkInput>) => {
    setSitesState((current) =>
      mapGroups(current, (group) => ({
        ...group,
        links: group.links.map((link) =>
          link.id === linkId ? applyLinkPatch(link, patch) : link,
        ),
      })),
    )
  }, [])

  const recordLinkVisit = useCallback((link: Pick<LinkItem, 'id' | 'url'>) => {
    const visitedAt = Date.now()
    setSitesState((current) => recordLinkVisitInSites(current, link, visitedAt))
  }, [])

  const deleteLink = useCallback((linkId: string) => {
    setSitesState((current) =>
      mapGroups(current, (group) => ({
        ...group,
        links: group.links.filter((link) => link.id !== linkId),
      })),
    )
  }, [])

  const toggleLink = useCallback((linkId: string) => {
    setSitesState((current) =>
      mapGroups(current, (group) => ({
        ...group,
        links: group.links.map((link) =>
          link.id === linkId ? { ...link, visible: !link.visible } : link,
        ),
      })),
    )
  }, [])

  const moveLink = useCallback((linkId: string, toGroupId: string, toIndex: number) => {
    setSitesState((current) => {
      let moving: LinkItem | null = null
      const stripped = current.categories.map((category) => ({
        ...category,
        groups: category.groups.map((group) => {
          const found = group.links.find((link) => link.id === linkId)
          if (found) moving = found
          return {
            ...group,
            links: group.links.filter((link) => link.id !== linkId),
          }
        }),
      }))
      if (!moving) return current
      for (const category of stripped) {
        const target = category.groups.find((group) => group.id === toGroupId)
        if (target) {
          target.links.splice(Math.max(0, Math.min(toIndex, target.links.length)), 0, moving)
          break
        }
      }
      return { ...current, categories: reindexCategories(stripped) }
    })
  }, [])

  const addMemo = useCallback((content = '') => {
    const id = createId('memo')
    setBoardState((current) => addMemoToBoard(current, content, Date.now(), id))
    return id
  }, [])

  const updateMemo = useCallback((id: string, content: string) => {
    setBoardState((current) => updateMemoInBoard(current, id, content))
  }, [])

  const deleteMemo = useCallback((id: string) => {
    setBoardState((current) => deleteMemoFromBoard(current, id))
  }, [])

  const moveMemo = useCallback((id: string, toIndex: number) => {
    setBoardState((current) => moveMemoInBoard(current, id, toIndex))
  }, [])

  const addTodo = useCallback((text: string) => {
    setBoardState((current) => addTodoToBoard(current, text))
  }, [])

  const toggleTodo = useCallback((id: string) => {
    setBoardState((current) => toggleTodoInBoard(current, id))
  }, [])

  const updateTodoText = useCallback((id: string, text: string) => {
    setBoardState((current) => updateTodoTextInBoard(current, id, text))
  }, [])

  const deleteTodo = useCallback((id: string) => {
    setBoardState((current) => deleteTodoFromBoard(current, id))
  }, [])

  const moveTodo = useCallback((id: string, toIndex: number) => {
    setBoardState((current) => moveTodoInBoard(current, id, toIndex))
  }, [])

  const clearCompletedTodos = useCallback(() => {
    setBoardState((current) => clearCompletedTodosFromBoard(current))
  }, [])

  const addEngine = useCallback(
    (input: Pick<SearchEngine, 'name' | 'category' | 'urlTemplate' | 'host'>) => {
      const name = input.name.trim()
      const urlTemplate = input.urlTemplate.trim()
      if (!name || !urlTemplate.includes('{q}')) return
      setEnginesState((current) => [
        ...current,
        {
          id: createId('engine'),
          name,
          category: input.category,
          urlTemplate,
          host: input.host?.trim() || undefined,
          builtin: false,
          enabled: true,
          order: current.length,
        },
      ])
    },
    [],
  )

  const updateEngine = useCallback((id: string, patch: Partial<SearchEngine>) => {
    setEnginesState((current) =>
      current.map((engine) => (engine.id === id ? { ...engine, ...patch, id } : engine)),
    )
  }, [])

  const deleteEngine = useCallback((id: string) => {
    setEnginesState((current) =>
      current
        .filter((engine) => engine.id !== id || engine.builtin)
        .map((engine, index) => ({ ...engine, order: index })),
    )
  }, [])

  const toggleEngine = useCallback((id: string) => {
    setEnginesState((current) =>
      current.map((engine) =>
        engine.id === id ? { ...engine, enabled: !engine.enabled } : engine,
      ),
    )
  }, [])

  const moveEngine = useCallback((id: string, toIndex: number) => {
    setEnginesState((current) => {
      const index = current.findIndex((engine) => engine.id === id)
      if (index < 0) return current
      const next = [...current]
      const [moved] = next.splice(index, 1)
      next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, moved)
      return next.map((engine, order) => ({ ...engine, order }))
    })
  }, [])

  const restoreEngines = useCallback(() => {
    setEnginesState(BUILTIN_ENGINES.map((engine) => ({ ...engine })))
    setSettingsState((current) => ({
      ...current,
      search: { ...current.search, engineId: 'baidu' },
    }))
  }, [])

  const importBackup = useCallback((backup: BackupFile, mode: 'replace' | 'merge') => {
    const next = applyBackup(backupStateRef.current, backup, mode)
    if (mode === 'replace') {
      setSettingsState(localizeDynamicWallpapers(next.settings))
    }
    setSitesState(next.sites)
    setEnginesState(next.engines)
    setBoardState(next.board)
    setToolsState(next.tools)
  }, [])

  const createBackup = useCallback(
    (): BackupFile => ({
      app: 'flyleaf',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      settings,
      sites,
      engines,
      board,
      tools,
    }),
    [settings, sites, engines, board, tools],
  )

  const replaceAllData = useCallback((data: ProfilePayload) => {
    setSettingsState(localizeDynamicWallpapers(data.settings))
    setSitesState(data.sites)
    setEnginesState(data.engines)
    setBoardState(data.board ?? emptyBoard())
    if (data.tools) setToolsState(data.tools)
  }, [])

  const resetAll = useCallback(async () => {
    resetLocalData()
    setSettingsState(DEFAULT_SETTINGS)
    setSitesState(SEED_SITES)
    setEnginesState(BUILTIN_ENGINES.map((engine) => ({ ...engine })))
    setBoardState(emptyBoard())
    setToolsState(emptyToolsData())
    window.setTimeout(() => window.location.reload(), 120)
  }, [])

  const activeEngine = useMemo(
    () =>
      engines.find((engine) => engine.id === settings.search.engineId) ??
      engines.find((engine) => engine.enabled) ??
      engines[0],
    [engines, settings.search.engineId],
  )

  const visibleEngines = useMemo(
    () => engines.filter((engine) => engine.enabled).sort((a, b) => a.order - b.order),
    [engines],
  )

  const visibleCategories = useMemo(
    () =>
      sites.categories
        .filter((category) => category.visible)
        .map((category) => ({
          ...category,
          groups: category.groups
            .filter((group) => group.visible)
            .map((group) => ({
              ...group,
              links: group.links.filter((link) => link.visible),
            }))
            .filter((group) => group.links.length > 0),
        }))
        .filter((category) => category.groups.length > 0),
    [sites],
  )

  const value: AppContextValue = {
    settings,
    sites,
    engines,
    board,
    tools,
    activeEngine,
    visibleEngines,
    visibleCategories,
    setSettings,
    setTools,
    updateToolCard,
    replaceToolCard,
    duplicateToolCard,
    removeToolCard,
    updateClock,
    updateSearch,
    updateLayout,
    updateQuote,
    updateAppearance,
    applyWallpaper,
    toggleFavoriteWallpaper,
    addCategory,
    renameCategory,
    deleteCategory,
    toggleCategory,
    moveCategory,
    restoreDefaultCategories,
    addGroup,
    renameGroup,
    deleteGroup,
    toggleGroup,
    moveGroup,
    addLink,
    updateLink,
    recordLinkVisit,
    deleteLink,
    toggleLink,
    moveLink,
    addMemo,
    updateMemo,
    deleteMemo,
    moveMemo,
    addTodo,
    toggleTodo,
    updateTodoText,
    deleteTodo,
    moveTodo,
    clearCompletedTodos,
    addEngine,
    updateEngine,
    deleteEngine,
    toggleEngine,
    moveEngine,
    restoreEngines,
    importBackup,
    createBackup,
    replaceAllData,
    resetAll,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
