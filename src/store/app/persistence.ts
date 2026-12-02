import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import type { BoardData, ProfilePayload, SearchEngine, Settings, SiteData, ToolsData } from '@/types'
import { TOOLS_DATA_KEY, readToolsData, writeToolsData } from '@/lib/model/tools/data'
import {
  STORAGE_KEYS,
  readBoard,
  readEngines,
  readSettings,
  readSites,
  writeBoard,
  writeEngines,
  writeSettings,
  writeSites,
} from '@/lib/storage/storage'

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

export interface WriteSkipState {
  settings: boolean
  sites: boolean
  engines: boolean
  board: boolean
  tools: boolean
}

export function createWriteSkipState(hasInitialData: boolean): WriteSkipState {
  return {
    settings: hasInitialData,
    sites: hasInitialData,
    engines: hasInitialData,
    board: hasInitialData,
    tools: hasInitialData,
  }
}

export function consumeWriteSkip(state: WriteSkipState, key: keyof WriteSkipState) {
  if (!state[key]) return false
  state[key] = false
  return true
}

export function useAppPersistence(
  state: AppState,
  setters: AppSetters,
  initialData: ProfilePayload | undefined,
  persist: boolean,
) {
  const skipWrite = useRef(createWriteSkipState(Boolean(initialData)))

  useEffect(() => {
    if (!persist) return
    if (consumeWriteSkip(skipWrite.current, 'settings')) return
    writeSettings(state.settings)
  }, [state.settings, persist])

  useEffect(() => {
    if (!persist) return
    if (consumeWriteSkip(skipWrite.current, 'sites')) return
    writeSites(state.sites)
  }, [state.sites, persist])

  useEffect(() => {
    if (!persist) return
    if (consumeWriteSkip(skipWrite.current, 'engines')) return
    writeEngines(state.engines)
  }, [state.engines, persist])

  useEffect(() => {
    if (!persist) return
    if (consumeWriteSkip(skipWrite.current, 'board')) return
    writeBoard(state.board)
  }, [state.board, persist])

  useEffect(() => {
    if (!persist) return
    if (consumeWriteSkip(skipWrite.current, 'tools')) return
    writeToolsData(state.tools)
  }, [state.tools, persist])

  useEffect(() => {
    if (!persist) return
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return
      if (event.key === STORAGE_KEYS.settings) {
        skipWrite.current.settings = true
        setters.setSettings(readSettings())
      }
      if (event.key === STORAGE_KEYS.sites) {
        skipWrite.current.sites = true
        setters.setSites(readSites())
      }
      if (event.key === STORAGE_KEYS.engines) {
        skipWrite.current.engines = true
        setters.setEngines(readEngines())
      }
      if (event.key === STORAGE_KEYS.board) {
        skipWrite.current.board = true
        setters.setBoard(readBoard())
      }
      if (event.key === TOOLS_DATA_KEY) {
        skipWrite.current.tools = true
        setters.setTools(readToolsData())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [persist, setters])
}
