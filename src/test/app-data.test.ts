import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BoardData, ToolsData } from '@/types'

const documents = vi.hoisted(() => ({
  read: vi.fn(),
  write: vi.fn(),
  clear: vi.fn(),
}))

vi.mock('@/lib/storage/document-store', () => ({
  readDocument: documents.read,
  writeDocument: documents.write,
  clearDocuments: documents.clear,
}))

import {
  clearAppDocuments,
  loadBoardData,
  loadToolsData,
  saveBoardData,
  saveToolsData,
} from '@/lib/storage/app-data'
import { TOOLS_DATA_KEY } from '@/lib/model/tools/data'
import { TOOLS_LAYOUT_KEY } from '@/lib/model/tools/layout'
import { STORAGE_KEYS } from '@/lib/storage/storage'

const legacyBoard: BoardData = {
  schemaVersion: 1,
  memos: [
    {
      id: 'memo-1',
      content: '# 旧的备忘录',
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
      order: 0,
    },
  ],
  todos: [],
}

const legacyTools: ToolsData = {
  schemaVersion: 1,
  pages: [
    {
      id: 'page-1',
      title: '工具',
      layout: [{ i: 'weather', x: 0, y: 0, w: 4, h: 3 }],
      hidden: [],
    },
  ],
  activePageId: 'page-1',
  cards: {
    weather: { type: 'weather', data: { city: '上海' } },
  },
}

beforeEach(() => {
  window.localStorage.clear()
  documents.read.mockReset()
  documents.write.mockReset()
  documents.clear.mockReset()
  documents.read.mockResolvedValue({ status: 'missing', data: null })
  documents.write.mockResolvedValue({ ok: true })
  documents.clear.mockResolvedValue({ ok: true })
})

describe('应用文档迁移与回退', () => {
  it('看板旧数据成功迁移到 IndexedDB 后删除旧键', async () => {
    window.localStorage.setItem(
      STORAGE_KEYS.board,
      JSON.stringify(legacyBoard),
    )

    await expect(loadBoardData()).resolves.toEqual(legacyBoard)
    expect(documents.write).toHaveBeenCalledWith('board', legacyBoard, {
      expectedRevision: 0,
    })
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBeNull()
  })

  it('IndexedDB 文档损坏时迁移旧看板数据并修复文档', async () => {
    documents.read.mockResolvedValue({ status: 'invalid', data: null })
    const raw = JSON.stringify(legacyBoard)
    window.localStorage.setItem(STORAGE_KEYS.board, raw)

    await expect(loadBoardData()).resolves.toEqual(legacyBoard)
    expect(documents.write).toHaveBeenCalledWith('board', legacyBoard, {
      expectedRevision: 0,
    })
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBeNull()
  })

  it('工具旧数据成功迁移后同时清理数据键和旧布局键', async () => {
    window.localStorage.setItem(
      TOOLS_DATA_KEY,
      JSON.stringify(legacyTools),
    )
    window.localStorage.setItem(
      TOOLS_LAYOUT_KEY,
      JSON.stringify({
        version: 2,
        pages: legacyTools.pages,
        activePageId: legacyTools.activePageId,
      }),
    )

    const result = await loadToolsData()

    expect(result.pages).toEqual(legacyTools.pages)
    expect(result.activePageId).toBe('page-1')
    expect(documents.write).toHaveBeenCalledWith(
      'tools',
      expect.objectContaining({
        schemaVersion: 1,
        activePageId: 'page-1',
      }),
      { expectedRevision: 0 },
    )
    expect(window.localStorage.getItem(TOOLS_DATA_KEY)).toBeNull()
    expect(window.localStorage.getItem(TOOLS_LAYOUT_KEY)).toBeNull()
  })

  it('IndexedDB 写入失败时把看板和工具数据回退到 localStorage', async () => {
    documents.write.mockResolvedValue({ ok: false, reason: 'quota' })

    await expect(saveBoardData(legacyBoard)).resolves.toEqual({
      ok: false,
      reason: 'quota',
    })
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBe(
      JSON.stringify(legacyBoard),
    )

    await expect(saveToolsData(legacyTools)).resolves.toEqual({
      ok: false,
      reason: 'quota',
    })
    expect(
      JSON.parse(window.localStorage.getItem(TOOLS_DATA_KEY) ?? 'null'),
    ).toEqual(legacyTools)
    expect(
      Number(window.localStorage.getItem(STORAGE_KEYS.boardFallbackAt)),
    ).toBeGreaterThan(0)
    expect(
      Number(window.localStorage.getItem(STORAGE_KEYS.toolsFallbackAt)),
    ).toBeGreaterThan(0)
  })

  it('回退副本比 IndexedDB 新时优先恢复并写回', async () => {
    const fallbackBoard: BoardData = {
      ...legacyBoard,
      memos: [
        ...legacyBoard.memos,
        {
          id: 'memo-2',
          content: '# 回退副本',
          createdAt: 1_700_000_000_100,
          updatedAt: 1_700_000_000_100,
          order: 1,
        },
      ],
    }
    documents.read.mockResolvedValue({
      status: 'ok',
      data: legacyBoard,
      updatedAt: 1_700_000_000_000,
    })
    window.localStorage.setItem(
      STORAGE_KEYS.board,
      JSON.stringify(fallbackBoard),
    )
    window.localStorage.setItem(
      STORAGE_KEYS.boardFallbackAt,
      '1700000000100',
    )

    await expect(loadBoardData()).resolves.toEqual(fallbackBoard)
    expect(documents.write).toHaveBeenCalledWith('board', fallbackBoard, {
      expectedRevision: 0,
    })
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBeNull()
    expect(
      window.localStorage.getItem(STORAGE_KEYS.boardFallbackAt),
    ).toBeNull()
  })

  it('IndexedDB 数据更新时清理较早的看板回退副本', async () => {
    documents.read.mockResolvedValue({
      status: 'ok',
      data: legacyBoard,
      updatedAt: 1_700_000_000_200,
      revision: 3,
    })
    window.localStorage.setItem(
      STORAGE_KEYS.board,
      JSON.stringify({
        ...legacyBoard,
        memos: [
          {
            ...legacyBoard.memos[0],
            content: '# 较旧的回退副本',
          },
        ],
      }),
    )
    window.localStorage.setItem(
      STORAGE_KEYS.boardFallbackAt,
      '1700000000100',
    )

    await expect(loadBoardData()).resolves.toEqual(legacyBoard)
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBeNull()
    expect(
      window.localStorage.getItem(STORAGE_KEYS.boardFallbackAt),
    ).toBeNull()
  })

  it('重置代际不匹配的回退副本不会复活旧数据', async () => {
    const fallbackBoard: BoardData = {
      ...legacyBoard,
      memos: [
        {
          id: 'stale-memo',
          content: '# 重置前的旧数据',
          createdAt: 1_700_000_000_200,
          updatedAt: 1_700_000_000_200,
          order: 0,
        },
      ],
    }
    documents.read.mockResolvedValue({
      status: 'ok',
      data: legacyBoard,
      updatedAt: 1_700_000_000_000,
      revision: 3,
      generation: 4,
    })
    window.localStorage.setItem(
      STORAGE_KEYS.board,
      JSON.stringify(fallbackBoard),
    )
    window.localStorage.setItem(
      STORAGE_KEYS.boardFallbackAt,
      '1700000000900',
    )
    window.localStorage.setItem(
      STORAGE_KEYS.boardFallbackGeneration,
      '3',
    )

    await expect(loadBoardData()).resolves.toEqual(legacyBoard)
    expect(documents.write).not.toHaveBeenCalled()
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBeNull()
    expect(
      window.localStorage.getItem(STORAGE_KEYS.boardFallbackGeneration),
    ).toBeNull()
  })

  it('写入失败时把当前代际写入回退副本', async () => {
    documents.write.mockResolvedValue({
      ok: false,
      reason: 'quota',
      generation: 7,
    })

    await saveBoardData(legacyBoard)

    expect(
      window.localStorage.getItem(STORAGE_KEYS.boardFallbackGeneration),
    ).toBe('7')
  })

  it('IndexedDB 不可用且修复写入失败时保留旧数据等待重试', async () => {
    documents.read.mockResolvedValue({ status: 'unavailable', data: null })
    documents.write.mockResolvedValue({ ok: false, reason: 'unavailable' })
    const raw = JSON.stringify(legacyBoard)
    window.localStorage.setItem(STORAGE_KEYS.board, raw)

    await expect(loadBoardData()).resolves.toEqual(legacyBoard)
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBe(raw)
  })

  it('清理应用文档时同时清理 IndexedDB 与旧 localStorage 键', async () => {
    window.localStorage.setItem(
      STORAGE_KEYS.board,
      JSON.stringify(legacyBoard),
    )
    window.localStorage.setItem(
      TOOLS_DATA_KEY,
      JSON.stringify(legacyTools),
    )
    window.localStorage.setItem(TOOLS_LAYOUT_KEY, '{}')
    window.localStorage.setItem(
      STORAGE_KEYS.boardFallbackGeneration,
      '2',
    )
    window.localStorage.setItem(
      STORAGE_KEYS.toolsFallbackGeneration,
      '2',
    )

    await clearAppDocuments()

    expect(documents.clear).toHaveBeenCalledTimes(1)
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBeNull()
    expect(window.localStorage.getItem(TOOLS_DATA_KEY)).toBeNull()
    expect(window.localStorage.getItem(TOOLS_LAYOUT_KEY)).toBeNull()
    expect(
      window.localStorage.getItem(STORAGE_KEYS.boardFallbackGeneration),
    ).toBeNull()
    expect(
      window.localStorage.getItem(STORAGE_KEYS.toolsFallbackGeneration),
    ).toBeNull()
  })

  it('清理 IndexedDB 失败时恢复旧 localStorage 快照', async () => {
    const boardRaw = JSON.stringify(legacyBoard)
    window.localStorage.setItem(STORAGE_KEYS.board, boardRaw)
    window.localStorage.setItem(
      TOOLS_DATA_KEY,
      JSON.stringify(legacyTools),
    )
    window.localStorage.setItem(
      STORAGE_KEYS.boardFallbackGeneration,
      '2',
    )
    documents.clear.mockResolvedValue({ ok: false, reason: 'unavailable' })

    await expect(clearAppDocuments()).resolves.toEqual({
      ok: false,
      reason: 'unavailable',
    })
    expect(window.localStorage.getItem(STORAGE_KEYS.board)).toBe(boardRaw)
    expect(
      JSON.parse(window.localStorage.getItem(TOOLS_DATA_KEY) ?? 'null'),
    ).toEqual(legacyTools)
    expect(
      window.localStorage.getItem(STORAGE_KEYS.boardFallbackGeneration),
    ).toBe('2')
  })
})
