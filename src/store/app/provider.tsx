import {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { BoardData, ProfilePayload, SearchEngine, Settings, SiteData, ToolsData } from '@/types'
import { readEngines, readSettings, readSites } from '@/lib/storage/storage'
import { loadBoardData, loadToolsData } from '@/lib/storage/app-data'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import { mergeBoardData } from '@/lib/storage/board-merge'
import { mergeToolsData } from '@/lib/storage/tools-merge'
import { useBackupActions } from './backup'
import {
  useAppPersistence,
  type HydratedDocuments,
} from './persistence'
import { useBoardSlice } from './slices/board'
import { useEnginesSlice } from './slices/engines'
import { useSettingsSlice } from './slices/settings'
import { useSitesSlice } from './slices/sites'
import { useToolsSlice } from './slices/tools'
import { AppContext } from './types'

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
    () => (initialData === undefined ? readSettings() : initialData.settings),
  )
  const [sites, setSitesState] = useState<SiteData>(
    () => (initialData === undefined ? readSites() : initialData.sites),
  )
  const [engines, setEnginesState] = useState<SearchEngine[]>(
    () => (initialData === undefined ? readEngines() : initialData.engines),
  )
  const [board, setBoardState] = useState<BoardData>(
    () => initialData?.board ?? emptyBoard(),
  )
  const [tools, setToolsState] = useState<ToolsData>(
    () => initialData?.tools ?? emptyToolsData(),
  )
  const [dataReady, setDataReady] = useState(initialData !== undefined)
  const pausePersistenceRef = useRef(false)
  const initialBoardRef = useRef(board)
  const initialToolsRef = useRef(tools)
  const hydratedDocumentsRef = useRef<HydratedDocuments>({})

  useEffect(() => {
    if (initialData !== undefined) {
      setDataReady(true)
      return
    }
    let cancelled = false
    void Promise.all([loadBoardData(), loadToolsData()])
      .then(([nextBoard, nextTools]) => {
        if (cancelled) return
        hydratedDocumentsRef.current.board = nextBoard
        hydratedDocumentsRef.current.tools = nextTools
        setBoardState((current) =>
          current === initialBoardRef.current
            ? nextBoard
            : mergeBoardData(nextBoard, current, initialBoardRef.current),
        )
        setToolsState((current) =>
          current === initialToolsRef.current
            ? nextTools
            : mergeToolsData(nextTools, current, initialToolsRef.current),
        )
        setDataReady(true)
      })
      .catch(() => {
        if (!cancelled) setDataReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [initialData])

  const setters = useMemo(
    () => ({
      setSettings: setSettingsState,
      setSites: setSitesState,
      setEngines: setEnginesState,
      setBoard: setBoardState,
      setTools: setToolsState,
    }),
    [],
  )

  useAppPersistence(
    { settings, sites, engines, board, tools },
    setters,
    persist,
    dataReady,
    pausePersistenceRef,
    hydratedDocumentsRef,
  )

  const settingsActions = useSettingsSlice(setSettingsState)
  const sitesActions = useSitesSlice(setSitesState)
  const enginesActions = useEnginesSlice(setEnginesState, setSettingsState)
  const boardActions = useBoardSlice(setBoardState)
  const toolsActions = useToolsSlice(setToolsState)

  const backupStateRef = useRef({ settings, sites, engines, board, tools })
  backupStateRef.current = { settings, sites, engines, board, tools }
  const backupActions = useBackupActions(backupStateRef, setters, pausePersistenceRef)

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

  const value = useMemo(
    () => ({
      settings,
      sites,
      engines,
      board,
      tools,
      dataReady,
      activeEngine,
      visibleEngines,
      visibleCategories,
      ...settingsActions,
      ...toolsActions,
      ...sitesActions,
      ...boardActions,
      ...enginesActions,
      ...backupActions,
    }),
    [
      settings,
      sites,
      engines,
      board,
      tools,
      dataReady,
      activeEngine,
      visibleEngines,
      visibleCategories,
      settingsActions,
      toolsActions,
      sitesActions,
      boardActions,
      enginesActions,
      backupActions,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
