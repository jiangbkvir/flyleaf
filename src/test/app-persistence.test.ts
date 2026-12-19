import { useMemo, useState, type MutableRefObject } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import {
  consumeWriteSkip,
  createWriteSkipState,
  useAppPersistence,
  type HydratedDocuments,
} from '@/store/app/persistence'
import type { BoardData, SearchEngine, Settings, SiteData, ToolsData } from '@/types'

type SaveResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason?: string }

const storageMocks = vi.hoisted(() => ({
  STORAGE_KEYS: {
    settings: 'flyleaf.v1.settings',
    sites: 'flyleaf.v1.sites',
    engines: 'flyleaf.v1.engines',
    board: 'flyleaf.v1.board',
  },
  readSettings: vi.fn(),
  readSites: vi.fn(),
  readEngines: vi.fn(),
  writeSettings: vi.fn(),
  writeSites: vi.fn(),
  writeEngines: vi.fn(),
}))

const appDataMocks = vi.hoisted(() => ({
  loadBoardData: vi.fn(),
  loadToolsData: vi.fn(),
  saveBoardData:
    vi.fn<
      (data: BoardData, base?: BoardData) => Promise<SaveResult<BoardData>>
    >(async (data) => ({ ok: true, data })),
  saveToolsData:
    vi.fn<
      (data: ToolsData, base?: ToolsData) => Promise<SaveResult<ToolsData>>
    >(async (data) => ({ ok: true, data })),
  flushBoardFallback: vi.fn(),
  flushToolsFallback: vi.fn(),
  clearLocalDocumentFallbacks: vi.fn(),
}))

const toastMocks = vi.hoisted(() => ({
  error: vi.fn(),
  warning: vi.fn(),
}))

const documentMocks = vi.hoisted(() => {
  let listener: ((name: 'board' | 'tools') => void) | null = null
  let reset: (() => void) | null = null
  const unsubscribe = vi.fn()
  const subscribe = vi.fn(
    (next: (name: 'board' | 'tools') => void, onReset?: () => void) => {
      listener = next
      reset = onReset ?? null
      return unsubscribe
    },
  )
  return {
    unsubscribe,
    subscribe,
    listener: () => listener,
    reset: () => reset,
    clear: () => {
      listener = null
      reset = null
    },
  }
})

vi.mock('@/lib/storage/storage', () => storageMocks)
vi.mock('@/lib/storage/app-data', () => appDataMocks)
vi.mock('sonner', () => ({ toast: toastMocks }))
vi.mock('@/lib/storage/document-store', () => ({
  subscribeDocumentChanges: documentMocks.subscribe,
}))

interface HarnessOptions {
  dataReady: boolean
  pauseRef?: MutableRefObject<boolean>
  hydratedRef?: MutableRefObject<HydratedDocuments>
}

function usePersistenceHarness({
  dataReady,
  pauseRef,
  hydratedRef,
}: HarnessOptions) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [sites, setSites] = useState<SiteData>(SEED_SITES)
  const [engines, setEngines] = useState<SearchEngine[]>(BUILTIN_ENGINES)
  const [board, setBoard] = useState<BoardData>(emptyBoard())
  const [tools, setTools] = useState<ToolsData>(emptyToolsData())
  const setters = useMemo(
    () => ({ setSettings, setSites, setEngines, setBoard, setTools }),
    [],
  )

  useAppPersistence(
    { settings, sites, engines, board, tools },
    setters,
    true,
    dataReady,
    pauseRef,
    hydratedRef,
  )

  return { setSettings, setSites, setEngines, setBoard, setTools, board, tools }
}

function nextBoard() {
  return {
    ...emptyBoard(),
    memos: [
      {
        id: 'remote-memo',
        content: '来自另一个标签页',
        createdAt: 1,
        updatedAt: 1,
        order: 0,
      },
    ],
  }
}

describe('应用持久化写入守卫', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    storageMocks.readSettings.mockReset()
    storageMocks.readSites.mockReset()
    storageMocks.readEngines.mockReset()
    storageMocks.writeSettings.mockReset()
    storageMocks.writeSites.mockReset()
    storageMocks.writeEngines.mockReset()
    appDataMocks.loadBoardData.mockReset()
    appDataMocks.loadToolsData.mockReset()
    appDataMocks.saveBoardData.mockReset()
    appDataMocks.saveBoardData.mockImplementation(async (data: BoardData) => ({
      ok: true,
      data,
    }))
    appDataMocks.saveToolsData.mockReset()
    appDataMocks.saveToolsData.mockImplementation(async (data: ToolsData) => ({
      ok: true,
      data,
    }))
    appDataMocks.flushBoardFallback.mockReset()
    appDataMocks.flushToolsFallback.mockReset()
    appDataMocks.clearLocalDocumentFallbacks.mockReset()
    appDataMocks.loadBoardData.mockResolvedValue(emptyBoard())
    appDataMocks.loadToolsData.mockResolvedValue(emptyToolsData())
    documentMocks.unsubscribe.mockReset()
    documentMocks.subscribe.mockClear()
    toastMocks.error.mockClear()
    toastMocks.warning.mockClear()
    documentMocks.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('没有初始数据时首次变更正常写入', () => {
    const state = createWriteSkipState(false)

    expect(consumeWriteSkip(state, 'settings')).toBe(false)
    expect(consumeWriteSkip(state, 'sites')).toBe(false)
  })

  it('使用初始数据时每个数据域只跳过首次写入', () => {
    const state = createWriteSkipState(true)

    expect(consumeWriteSkip(state, 'settings')).toBe(true)
    expect(consumeWriteSkip(state, 'settings')).toBe(false)
    expect(consumeWriteSkip(state, 'sites')).toBe(true)
    expect(consumeWriteSkip(state, 'engines')).toBe(true)
    expect(consumeWriteSkip(state, 'board')).toBe(true)
    expect(consumeWriteSkip(state, 'tools')).toBe(true)
  })

  it('首次挂载不回写未变化的数据', () => {
    renderHook(() => usePersistenceHarness({ dataReady: true }))

    act(() => vi.advanceTimersByTime(500))

    expect(storageMocks.writeSettings).not.toHaveBeenCalled()
    expect(storageMocks.writeSites).not.toHaveBeenCalled()
    expect(storageMocks.writeEngines).not.toHaveBeenCalled()
    expect(appDataMocks.saveBoardData).not.toHaveBeenCalled()
    expect(appDataMocks.saveToolsData).not.toHaveBeenCalled()
  })

  it('state 引用真实变化后按数据域写入', () => {
    const { result } = renderHook(() =>
      usePersistenceHarness({ dataReady: true }),
    )

    act(() => {
      result.current.setSettings((current) => ({
        ...current,
        clock: { ...current.clock, showSeconds: !current.clock.showSeconds },
      }))
      result.current.setSites((current) => ({ ...current }))
      result.current.setEngines((current) => [...current])
    })

    expect(storageMocks.writeSettings).toHaveBeenCalledTimes(1)
    expect(storageMocks.writeSites).toHaveBeenCalledTimes(1)
    expect(storageMocks.writeEngines).toHaveBeenCalledTimes(1)

    act(() => {
      result.current.setBoard(nextBoard())
      result.current.setTools((current) => ({ ...current }))
    })
    act(() => vi.advanceTimersByTime(160))

    expect(appDataMocks.saveBoardData).toHaveBeenCalledTimes(1)
    expect(appDataMocks.saveToolsData).toHaveBeenCalledTimes(1)
  })

  it('board 和 tools 水合完成前不写入，完成后保存水合期间的本地修改', () => {
    const { result, rerender } = renderHook(
      ({ dataReady }: { dataReady: boolean }) =>
        usePersistenceHarness({ dataReady }),
      { initialProps: { dataReady: false } },
    )

    act(() => {
      result.current.setBoard(nextBoard())
      result.current.setTools((current) => ({ ...current }))
      vi.advanceTimersByTime(500)
    })

    expect(appDataMocks.saveBoardData).not.toHaveBeenCalled()
    expect(appDataMocks.saveToolsData).not.toHaveBeenCalled()

    rerender({ dataReady: true })
    act(() => vi.advanceTimersByTime(160))
    expect(appDataMocks.saveBoardData).toHaveBeenCalledTimes(1)
    expect(appDataMocks.saveToolsData).toHaveBeenCalledTimes(1)
  })

  it('异步水合完成时不会把已加载文档回写 IndexedDB', () => {
    const hydratedRef: MutableRefObject<HydratedDocuments> = { current: {} }
    const loadedBoard = nextBoard()
    const loadedTools: ToolsData = {
      ...emptyToolsData(),
      pages: [
        {
          id: 'hydrated-page',
          title: '已加载工具',
          layout: [{ i: 'weather', x: 0, y: 0, w: 4, h: 4 }],
          hidden: [],
        },
      ],
      activePageId: 'hydrated-page',
    }
    const { result, rerender } = renderHook(
      ({ dataReady }: { dataReady: boolean }) =>
        usePersistenceHarness({ dataReady, hydratedRef }),
      { initialProps: { dataReady: false } },
    )

    act(() => {
      hydratedRef.current.board = loadedBoard
      hydratedRef.current.tools = loadedTools
      result.current.setBoard(loadedBoard)
      result.current.setTools(loadedTools)
    })
    rerender({ dataReady: true })
    act(() => vi.advanceTimersByTime(500))

    expect(appDataMocks.saveBoardData).not.toHaveBeenCalled()
    expect(appDataMocks.saveToolsData).not.toHaveBeenCalled()
    expect(hydratedRef.current).toEqual({})
  })

  it('IndexedDB 外部变更引起的回声不会再次写入', async () => {
    appDataMocks.loadBoardData.mockResolvedValue(nextBoard())
    renderHook(() => usePersistenceHarness({ dataReady: true }))

    const listener = documentMocks.listener()
    expect(listener).toBeTypeOf('function')

    await act(async () => {
      listener?.('board')
      await Promise.resolve()
    })
    act(() => vi.advanceTimersByTime(500))

    expect(appDataMocks.loadBoardData).toHaveBeenCalledTimes(1)
    expect(appDataMocks.saveBoardData).not.toHaveBeenCalled()
  })

  it('暂停持久化后不写入任何数据域', () => {
    const pauseRef = { current: true }
    const { result } = renderHook(() =>
      usePersistenceHarness({ dataReady: true, pauseRef }),
    )

    act(() => {
      result.current.setSettings((current) => ({
        ...current,
        clock: { ...current.clock, showSeconds: !current.clock.showSeconds },
      }))
      result.current.setBoard(nextBoard())
      vi.advanceTimersByTime(500)
    })

    expect(storageMocks.writeSettings).not.toHaveBeenCalled()
    expect(appDataMocks.saveBoardData).not.toHaveBeenCalled()
  })

  it('异步外部刷新返回时不会覆盖用户刚修改的看板', async () => {
    let resolveBoard!: (value: BoardData) => void
    const pending = new Promise<BoardData>((resolve) => {
      resolveBoard = resolve
    })
    appDataMocks.loadBoardData.mockReturnValue(pending)
    const { result } = renderHook(() =>
      usePersistenceHarness({ dataReady: true }),
    )
    const localBoard = nextBoard()

    await act(async () => {
      documentMocks.listener()?.('board')
      await Promise.resolve()
    })
    act(() => result.current.setBoard(localBoard))

    await act(async () => {
      resolveBoard({
        ...emptyBoard(),
        memos: [
          {
            id: 'remote-memo',
            content: '远端旧内容',
            createdAt: 1,
            updatedAt: 1,
            order: 0,
          },
        ],
      })
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(result.current.board).toBe(localBoard)
  })

  it('本地有未保存修改时忽略外部文档刷新', async () => {
    appDataMocks.loadBoardData.mockResolvedValue({
      ...emptyBoard(),
      memos: [
        {
          id: 'remote-memo',
          content: '远端旧内容',
          createdAt: 1,
          updatedAt: 1,
          order: 0,
        },
      ],
    })
    const { result } = renderHook(() =>
      usePersistenceHarness({ dataReady: true }),
    )
    const localBoard = nextBoard()

    act(() => result.current.setBoard(localBoard))
    await act(async () => {
      documentMocks.listener()?.('board')
      await Promise.resolve()
    })

    expect(result.current.board).toBe(localBoard)
  })

  it('收到跨标签页重置时清空看板和工具并取消旧写入', () => {
    const { result } = renderHook(() =>
      usePersistenceHarness({ dataReady: true }),
    )

    act(() => {
      result.current.setBoard(nextBoard())
      result.current.setTools((current) => ({ ...current }))
    })

    act(() => documentMocks.reset()?.())
    act(() => vi.advanceTimersByTime(500))

    expect(result.current.board).toEqual(emptyBoard())
    expect(result.current.tools).toEqual(emptyToolsData())
    expect(appDataMocks.saveBoardData).not.toHaveBeenCalled()
    expect(appDataMocks.saveToolsData).not.toHaveBeenCalled()
    expect(appDataMocks.clearLocalDocumentFallbacks).toHaveBeenCalledTimes(1)
  })

  it('水合前收到外部文档变更时，就绪后补读一次', async () => {
    documentMocks.clear()
    const { rerender } = renderHook(
      ({ dataReady }: { dataReady: boolean }) =>
        usePersistenceHarness({ dataReady }),
      { initialProps: { dataReady: false } },
    )

    act(() => documentMocks.listener()?.('board'))
    expect(appDataMocks.loadBoardData).not.toHaveBeenCalled()

    rerender({ dataReady: true })
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(appDataMocks.loadBoardData).toHaveBeenCalledTimes(1)
  })

  it('水合前的待补读任务会被重置取消', async () => {
    const { rerender } = renderHook(
      ({ dataReady }: { dataReady: boolean }) =>
        usePersistenceHarness({ dataReady }),
      { initialProps: { dataReady: false } },
    )

    act(() => documentMocks.listener()?.('board'))
    act(() => documentMocks.reset()?.())
    rerender({ dataReady: true })
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(appDataMocks.loadBoardData).not.toHaveBeenCalled()
  })

  it('页面隐藏时同步写入待保存数据的回退副本', () => {
    const { result } = renderHook(() =>
      usePersistenceHarness({ dataReady: true }),
    )
    const board = nextBoard()

    act(() => result.current.setBoard(board))
    act(() => {
      window.dispatchEvent(new Event('pagehide'))
    })

    expect(appDataMocks.flushBoardFallback).toHaveBeenCalledWith(board)
  })

  it('旧 localStorage 回退键变化时优先读取回退副本', async () => {
    renderHook(() => usePersistenceHarness({ dataReady: true }))

    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: storageMocks.STORAGE_KEYS.board,
          newValue: '{}',
          storageArea: window.localStorage,
        }),
      )
      await Promise.resolve()
    })

    expect(appDataMocks.loadBoardData).toHaveBeenCalledWith({
      preferLegacy: true,
    })
  })

  it('保存失败时显示一次可见警告，后续相同错误不重复打扰', async () => {
    appDataMocks.saveBoardData.mockResolvedValue({
      ok: false,
      reason: 'quota',
    })
    const { result } = renderHook(() =>
      usePersistenceHarness({ dataReady: true }),
    )

    act(() => result.current.setBoard(nextBoard()))
    await act(async () => {
      vi.advanceTimersByTime(160)
      await Promise.resolve()
    })
    act(() => result.current.setBoard(nextBoard()))
    await act(async () => {
      vi.advanceTimersByTime(160)
      await Promise.resolve()
    })

    expect(toastMocks.error).toHaveBeenCalledTimes(1)
  })
})
