import type { Dispatch, SetStateAction } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import type { DocumentClearResult } from '@/lib/storage/document-store'
import { useBackupActions } from '@/store/app/backup'
import type {
  BoardData,
  BookmarkCategory,
  SearchEngine,
  Settings,
  SiteData,
  ToolsData,
} from '@/types'

const resetMocks = vi.hoisted(() => ({
  clearAppDocuments: vi.fn(
    async (): Promise<DocumentClearResult> => ({ ok: true }),
  ),
  clearDynamicWallpaperCache: vi.fn(async () => undefined),
  resetLocalData: vi.fn(),
}))

vi.mock('@/lib/storage/app-data', () => ({
  clearAppDocuments: resetMocks.clearAppDocuments,
}))

vi.mock('@/lib/storage/dynamic-wallpaper-cache', () => ({
  clearDynamicWallpaperCache: resetMocks.clearDynamicWallpaperCache,
}))

vi.mock('@/lib/storage/storage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/storage/storage')>()
  return {
    ...actual,
    resetLocalData: resetMocks.resetLocalData,
  }
})

const nextCategories: BookmarkCategory[] = [
  {
    id: 'imported',
    name: '导入分类',
    order: 0,
    visible: true,
    groups: [],
  },
]

function setupActions(
  pausePersistenceRef?: { current: boolean },
) {
  const stateRef = {
    current: {
      settings: DEFAULT_SETTINGS,
      sites: SEED_SITES,
      engines: BUILTIN_ENGINES,
      board: emptyBoard(),
      tools: emptyToolsData(),
    },
  }
  const setters = {
    setSettings: vi.fn<Dispatch<SetStateAction<Settings>>>(),
    setSites: vi.fn<Dispatch<SetStateAction<SiteData>>>(),
    setEngines: vi.fn<Dispatch<SetStateAction<SearchEngine[]>>>(),
    setBoard: vi.fn<Dispatch<SetStateAction<BoardData>>>(),
    setTools: vi.fn<Dispatch<SetStateAction<ToolsData>>>(),
  }
  const { result } = renderHook(() =>
    useBackupActions(stateRef, setters, pausePersistenceRef),
  )
  return { result, setters }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('应用数据替换动作', () => {
  it('书签导入只更新 sites.categories，不覆盖其他数据域', () => {
    const { result, setters } = setupActions()

    act(() => result.current.applyBookmarksOnly(nextCategories))

    expect(setters.setSites).toHaveBeenCalledTimes(1)
    expect(setters.setSettings).not.toHaveBeenCalled()
    expect(setters.setEngines).not.toHaveBeenCalled()
    expect(setters.setBoard).not.toHaveBeenCalled()
    expect(setters.setTools).not.toHaveBeenCalled()
    const update = setters.setSites.mock.calls[0][0]
    const next = typeof update === 'function' ? update(SEED_SITES) : update
    expect(next).toEqual({ ...SEED_SITES, categories: nextCategories })
  })

  it('完整资料替换缺失看板和工具时写入空数据', () => {
    const { result, setters } = setupActions()

    act(() =>
      result.current.replaceAllData({
        settings: DEFAULT_SETTINGS,
        sites: SEED_SITES,
        engines: BUILTIN_ENGINES,
      }),
    )

    expect(setters.setBoard).toHaveBeenCalledWith(emptyBoard())
    expect(setters.setTools).toHaveBeenCalledWith(emptyToolsData())
  })

  it('恢复默认会暂停持久化并清空文档、动态壁纸和本地存储', async () => {
    vi.useFakeTimers()
    resetMocks.clearAppDocuments.mockClear()
    resetMocks.clearDynamicWallpaperCache.mockClear()
    resetMocks.resetLocalData.mockClear()
    const pausePersistenceRef = { current: false }
    const { result, setters } = setupActions(pausePersistenceRef)

    await act(async () => {
      await result.current.resetAll()
    })

    expect(pausePersistenceRef.current).toBe(true)
    expect(resetMocks.clearAppDocuments).toHaveBeenCalledTimes(1)
    expect(resetMocks.clearDynamicWallpaperCache).toHaveBeenCalledTimes(1)
    expect(resetMocks.resetLocalData).toHaveBeenCalledTimes(1)
    expect(setters.setSettings).toHaveBeenCalledWith(DEFAULT_SETTINGS)
    expect(setters.setSites).toHaveBeenCalledWith(SEED_SITES)
    expect(setters.setEngines).toHaveBeenCalledWith(
      BUILTIN_ENGINES.map((engine) => ({ ...engine })),
    )
    expect(setters.setBoard).toHaveBeenCalledWith(emptyBoard())
    expect(setters.setTools).toHaveBeenCalledWith(emptyToolsData())
  })

  it('文档清理失败时保留本地数据并恢复持久化', async () => {
    vi.useFakeTimers()
    resetMocks.clearAppDocuments.mockResolvedValueOnce({
      ok: false,
      reason: 'unavailable',
    })
    resetMocks.clearAppDocuments.mockClear()
    resetMocks.clearDynamicWallpaperCache.mockClear()
    resetMocks.resetLocalData.mockClear()
    const pausePersistenceRef = { current: true }
    const { result, setters } = setupActions(pausePersistenceRef)

    await act(async () => {
      await result.current.resetAll()
    })

    expect(pausePersistenceRef.current).toBe(false)
    expect(resetMocks.clearAppDocuments).toHaveBeenCalledTimes(1)
    expect(resetMocks.clearDynamicWallpaperCache).not.toHaveBeenCalled()
    expect(resetMocks.resetLocalData).not.toHaveBeenCalled()
    expect(setters.setSettings).not.toHaveBeenCalled()
    expect(setters.setSites).not.toHaveBeenCalled()
    expect(setters.setEngines).not.toHaveBeenCalled()
    expect(setters.setBoard).not.toHaveBeenCalled()
    expect(setters.setTools).not.toHaveBeenCalled()
  })
})
