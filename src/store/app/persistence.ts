import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react'
import { toast } from 'sonner'
import type { BoardData, SearchEngine, Settings, SiteData, ToolsData } from '@/types'
import { TOOLS_DATA_KEY } from '@/lib/model/tools/data'
import {
  STORAGE_KEYS,
  readEngines,
  readSettings,
  readSites,
  writeEngines,
  writeSettings,
  writeSites,
} from '@/lib/storage/storage'
import {
  clearLocalDocumentFallbacks,
  flushBoardFallback,
  flushToolsFallback,
  loadBoardData,
  loadToolsData,
  saveBoardData,
  saveToolsData,
  type LoadDocumentOptions,
} from '@/lib/storage/app-data'
import { subscribeDocumentChanges } from '@/lib/storage/document-store'
import { translateCurrent } from '@/lib/i18n/current'

interface AppState {
  settings: Settings
  sites: SiteData
  engines: SearchEngine[]
  board: BoardData
  tools: ToolsData
}

interface AppSetters {
  setSettings: Dispatch<SetStateAction<Settings>>
  setSites: Dispatch<SetStateAction<SiteData>>
  setEngines: Dispatch<SetStateAction<SearchEngine[]>>
  setBoard: Dispatch<SetStateAction<BoardData>>
  setTools: Dispatch<SetStateAction<ToolsData>>
}

export interface HydratedDocuments {
  board?: BoardData
  tools?: ToolsData
}

export interface WriteSkipState {
  settings: boolean
  sites: boolean
  engines: boolean
  board: boolean
  tools: boolean
}

export function createWriteSkipState(skipFirst: boolean): WriteSkipState {
  return {
    settings: skipFirst,
    sites: skipFirst,
    engines: skipFirst,
    board: skipFirst,
    tools: skipFirst,
  }
}

export function consumeWriteSkip(state: WriteSkipState, key: keyof WriteSkipState) {
  if (!state[key]) return false
  state[key] = false
  return true
}

type DocumentName = 'board' | 'tools'

interface PersistenceRuntime {
  applied: {
    settings?: Settings
    sites?: SiteData
    engines?: SearchEngine[]
    board?: BoardData
    tools?: ToolsData
  }
  dirty: Record<DocumentName, boolean>
  tickets: Record<DocumentName, number>
  resetEpoch: number
  timers: Record<DocumentName, number | undefined>
  failureNotified: Record<DocumentName, boolean>
}

const DOCUMENT_SAVE_DELAY = 160

function createRuntime(state: AppState): PersistenceRuntime {
  return {
    applied: {
      settings: state.settings,
      sites: state.sites,
      engines: state.engines,
      board: state.board,
      tools: state.tools,
    },
    dirty: { board: false, tools: false },
    tickets: { board: 0, tools: 0 },
    resetEpoch: 0,
    timers: { board: undefined, tools: undefined },
    failureNotified: { board: false, tools: false },
  }
}

export function useAppPersistence(
  state: AppState,
  setters: AppSetters,
  persist: boolean,
  dataReady: boolean,
  pauseRef?: MutableRefObject<boolean>,
  hydratedRef?: MutableRefObject<HydratedDocuments>,
) {
  const stateRef = useRef(state)
  stateRef.current = state
  const runtimeRef = useRef<PersistenceRuntime | null>(null)
  if (!runtimeRef.current) runtimeRef.current = createRuntime(state)
  const runtime = runtimeRef.current
  const pendingReloadsRef = useRef(
    new Map<DocumentName, LoadDocumentOptions>(),
  )

  const applyBoard = useCallback(
    (next: BoardData) => {
      runtime.applied.board = next
      runtime.dirty.board = false
      runtime.failureNotified.board = false
      stateRef.current = { ...stateRef.current, board: next }
      setters.setBoard(next)
    },
    [runtime, setters],
  )

  const applyTools = useCallback(
    (next: ToolsData) => {
      runtime.applied.tools = next
      runtime.dirty.tools = false
      runtime.failureNotified.tools = false
      stateRef.current = { ...stateRef.current, tools: next }
      setters.setTools(next)
    },
    [runtime, setters],
  )

  const reloadDocument = useCallback(
    async (name: DocumentName, options: LoadDocumentOptions = {}) => {
      if (pauseRef?.current) return
      if (!dataReady) {
        const previous = pendingReloadsRef.current.get(name)
        pendingReloadsRef.current.set(name, {
          preferLegacy: Boolean(
            previous?.preferLegacy || options.preferLegacy,
          ),
        })
        return
      }
      if (runtime.dirty[name]) return
      const ticket = runtime.tickets[name] + 1
      runtime.tickets[name] = ticket
      const epoch = runtime.resetEpoch
      const snapshot = stateRef.current[name]
      const loaded =
        name === 'board'
          ? await loadBoardData(options)
          : await loadToolsData(options)
      if (
        ticket !== runtime.tickets[name] ||
        epoch !== runtime.resetEpoch ||
        pauseRef?.current ||
        runtime.dirty[name] ||
        stateRef.current[name] !== snapshot
      ) {
        return
      }
      if (name === 'board') applyBoard(loaded as BoardData)
      else applyTools(loaded as ToolsData)
    },
    [applyBoard, applyTools, dataReady, pauseRef, runtime],
  )

  const persistDocument = useCallback(
    async (name: DocumentName, snapshot: BoardData | ToolsData, epoch: number) => {
      let result:
        | Awaited<ReturnType<typeof saveBoardData>>
        | Awaited<ReturnType<typeof saveToolsData>>
      try {
        result =
          name === 'board'
            ? await saveBoardData(
                snapshot as BoardData,
                runtime.applied.board,
              )
            : await saveToolsData(
                snapshot as ToolsData,
                runtime.applied.tools,
              )
      } catch {
        result = { ok: false, reason: 'error' }
      }
      if (epoch !== runtime.resetEpoch) return
      if (result.ok) {
        if (stateRef.current[name] === snapshot) {
          if (name === 'board') {
            applyBoard(result.data as BoardData)
          } else {
            applyTools(result.data as ToolsData)
          }
        }
        runtime.failureNotified[name] = false
        return
      }
      if (result.reason === 'reset') {
        runtime.dirty[name] = false
        runtime.failureNotified[name] = false
        return
      }
      if (!runtime.failureNotified[name]) {
        runtime.failureNotified[name] = true
        toast.error(translateCurrent('storage.documentSaveFailed'))
      }
    },
    [applyBoard, applyTools, runtime],
  )

  const resetDocuments = useCallback(() => {
    if (pauseRef?.current) return
    clearLocalDocumentFallbacks()
    pendingReloadsRef.current.clear()
    runtime.resetEpoch += 1
    runtime.tickets.board += 1
    runtime.tickets.tools += 1
    runtime.dirty.board = false
    runtime.dirty.tools = false
    if (runtime.timers.board !== undefined) {
      window.clearTimeout(runtime.timers.board)
      runtime.timers.board = undefined
    }
    if (runtime.timers.tools !== undefined) {
      window.clearTimeout(runtime.timers.tools)
      runtime.timers.tools = undefined
    }
    const nextBoard = { schemaVersion: 1 as const, memos: [], todos: [] }
    const nextTools = { schemaVersion: 1 as const, pages: [], activePageId: '', cards: {} }
    runtime.applied.board = nextBoard
    runtime.applied.tools = nextTools
    runtime.failureNotified.board = false
    runtime.failureNotified.tools = false
    stateRef.current = {
      ...stateRef.current,
      board: nextBoard,
      tools: nextTools,
    }
    setters.setBoard(nextBoard)
    setters.setTools(nextTools)
  }, [pauseRef, runtime, setters])

  const flushDirtyDocuments = useCallback(() => {
    if (!persist || !dataReady || pauseRef?.current) return
    ;(['board', 'tools'] as DocumentName[]).forEach((name) => {
      const snapshot = stateRef.current[name]
      if (runtime.applied[name] === snapshot) return
      if (name === 'board') {
        flushBoardFallback(snapshot as BoardData)
      } else {
        flushToolsFallback(snapshot as ToolsData)
      }
      runtime.dirty[name] = true
      const timer = runtime.timers[name]
      if (timer !== undefined) {
        window.clearTimeout(timer)
        runtime.timers[name] = undefined
      }
      void persistDocument(name, snapshot, runtime.resetEpoch)
    })
  }, [dataReady, persist, pauseRef, persistDocument, runtime])

  useEffect(() => {
    if (!dataReady) return
    const hydrated = hydratedRef?.current
    if (!hydrated) return
    if (hydrated.board !== undefined) {
      runtime.applied.board = hydrated.board
      if (stateRef.current.board === hydrated.board) {
        runtime.dirty.board = false
        runtime.failureNotified.board = false
      } else {
        runtime.dirty.board = true
      }
      delete hydrated.board
    }
    if (hydrated.tools !== undefined) {
      runtime.applied.tools = hydrated.tools
      if (stateRef.current.tools === hydrated.tools) {
        runtime.dirty.tools = false
        runtime.failureNotified.tools = false
      } else {
        runtime.dirty.tools = true
      }
      delete hydrated.tools
    }
  }, [dataReady, hydratedRef, runtime])

  useEffect(() => {
    if (!dataReady || !persist || pauseRef?.current) return
    const pending = [...pendingReloadsRef.current.entries()]
    if (pending.length === 0) return
    pendingReloadsRef.current.clear()
    pending.forEach(([name, options]) => {
      void reloadDocument(name, options)
    })
  }, [dataReady, pauseRef, persist, reloadDocument])

  useEffect(() => {
    if (!persist || !dataReady || typeof document === 'undefined') return
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushDirtyDocuments()
    }
    const onPageHide = () => flushDirtyDocuments()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [dataReady, flushDirtyDocuments, persist])

  useEffect(() => {
    if (!persist || pauseRef?.current) return
    if (runtime.applied.settings === state.settings) return
    writeSettings(state.settings)
  }, [pauseRef, persist, runtime, state.settings])

  useEffect(() => {
    if (!persist || pauseRef?.current) return
    if (runtime.applied.sites === state.sites) return
    writeSites(state.sites)
  }, [pauseRef, persist, runtime, state.sites])

  useEffect(() => {
    if (!persist || pauseRef?.current) return
    if (runtime.applied.engines === state.engines) return
    writeEngines(state.engines)
  }, [pauseRef, persist, runtime, state.engines])

  useEffect(() => {
    if (!persist || !dataReady || pauseRef?.current) return
    if (runtime.applied.board === state.board) return
    runtime.dirty.board = true
    const snapshot = state.board
    const epoch = runtime.resetEpoch
    const timer = window.setTimeout(() => {
      if (runtime.timers.board === timer) runtime.timers.board = undefined
      if (pauseRef?.current) return
      if (runtime.resetEpoch !== epoch) return
      if (stateRef.current.board !== snapshot) return
      void persistDocument('board', snapshot, epoch)
    }, DOCUMENT_SAVE_DELAY)
    runtime.timers.board = timer
    return () => {
      window.clearTimeout(timer)
      if (runtime.timers.board === timer) runtime.timers.board = undefined
    }
  }, [dataReady, pauseRef, persist, persistDocument, runtime, state.board])

  useEffect(() => {
    if (!persist || !dataReady || pauseRef?.current) return
    if (runtime.applied.tools === state.tools) return
    runtime.dirty.tools = true
    const snapshot = state.tools
    const epoch = runtime.resetEpoch
    const timer = window.setTimeout(() => {
      if (runtime.timers.tools === timer) runtime.timers.tools = undefined
      if (pauseRef?.current) return
      if (runtime.resetEpoch !== epoch) return
      if (stateRef.current.tools !== snapshot) return
      void persistDocument('tools', snapshot, epoch)
    }, DOCUMENT_SAVE_DELAY)
    runtime.timers.tools = timer
    return () => {
      window.clearTimeout(timer)
      if (runtime.timers.tools === timer) runtime.timers.tools = undefined
    }
  }, [dataReady, pauseRef, persist, persistDocument, runtime, state.tools])

  useEffect(() => {
    if (!persist) return
    const onStorage = (event: StorageEvent) => {
      if (pauseRef?.current) return
      if (event.storageArea !== window.localStorage) return
      if (event.key === STORAGE_KEYS.settings) {
        const next = readSettings()
        runtime.applied.settings = next
        setters.setSettings(next)
      }
      if (event.key === STORAGE_KEYS.sites) {
        const next = readSites()
        runtime.applied.sites = next
        setters.setSites(next)
      }
      if (event.key === STORAGE_KEYS.engines) {
        const next = readEngines()
        runtime.applied.engines = next
        setters.setEngines(next)
      }
      if (event.key === STORAGE_KEYS.board && event.newValue !== null) {
        void reloadDocument('board', { preferLegacy: true })
      }
      if (event.key === TOOLS_DATA_KEY && event.newValue !== null) {
        void reloadDocument('tools', { preferLegacy: true })
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [pauseRef, persist, reloadDocument, runtime, setters])

  useEffect(() => {
    if (!persist) return
    const unsubscribe = subscribeDocumentChanges(
      (name) => {
        if (pauseRef?.current) return
        if (name === 'board' || name === 'tools') void reloadDocument(name)
      },
      resetDocuments,
    )
    return unsubscribe
  }, [pauseRef, persist, reloadDocument, resetDocuments])
}
