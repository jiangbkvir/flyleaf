import type { Dispatch, SetStateAction } from 'react'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import { emptyToolsData } from '@/lib/model/tools/data'
import { useBackupActions } from '@/store/app/backup'
import type {
  BoardData,
  BookmarkCategory,
  SearchEngine,
  Settings,
  SiteData,
  ToolsData,
} from '@/types'

const nextCategories: BookmarkCategory[] = [
  {
    id: 'imported',
    name: '导入分类',
    order: 0,
    visible: true,
    groups: [],
  },
]

function setupActions() {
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
  const { result } = renderHook(() => useBackupActions(stateRef, setters))
  return { result, setters }
}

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
})
