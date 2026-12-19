import { describe, expect, it } from 'vitest'
import { mergeBoardData } from '@/lib/storage/board-merge'
import { mergeToolsData } from '@/lib/storage/tools-merge'
import type { BoardData, ToolsData } from '@/types'

describe('跨标签页文档三方合并', () => {
  it('看板同时保留双方新增内容，并按更新时间解决同一条备忘录冲突', () => {
    const base: BoardData = {
      schemaVersion: 1,
      memos: [
        {
          id: 'memo-a',
          content: '旧内容',
          createdAt: 1,
          updatedAt: 1,
          order: 0,
        },
      ],
      todos: [
        {
          id: 'todo-a',
          text: '旧待办',
          done: false,
          createdAt: 1,
          order: 0,
        },
      ],
    }
    const current: BoardData = {
      schemaVersion: 1,
      memos: [
        {
          id: 'memo-a',
          content: '本标签页旧内容',
          createdAt: 1,
          updatedAt: 2,
          order: 0,
        },
        {
          id: 'memo-b',
          content: '本标签页新增',
          createdAt: 3,
          updatedAt: 3,
          order: 1,
        },
      ],
      todos: [
        {
          id: 'todo-a',
          text: '旧待办',
          done: true,
          completedAt: 100,
          createdAt: 1,
          order: 0,
        },
      ],
    }
    const incoming: BoardData = {
      schemaVersion: 1,
      memos: [
        {
          id: 'memo-a',
          content: '另一标签页较新内容',
          createdAt: 1,
          updatedAt: 4,
          order: 0,
        },
        {
          id: 'memo-c',
          content: '另一标签页新增',
          createdAt: 5,
          updatedAt: 5,
          order: 2,
        },
      ],
      todos: [
        {
          id: 'todo-a',
          text: '另一标签页改文本',
          done: false,
          createdAt: 1,
          order: 0,
        },
      ],
    }

    const merged = mergeBoardData(current, incoming, base)

    expect(merged.memos.map((memo) => [memo.id, memo.content])).toEqual([
      ['memo-a', '另一标签页较新内容'],
      ['memo-b', '本标签页新增'],
      ['memo-c', '另一标签页新增'],
    ])
    expect(merged.todos[0]).toMatchObject({
      id: 'todo-a',
      text: '另一标签页改文本',
      done: true,
      completedAt: 100,
    })
  })

  it('工具页同时合并位置、尺寸、隐藏项和卡片数据', () => {
    const base: ToolsData = {
      schemaVersion: 1,
      pages: [
        {
          id: 'page-1',
          title: '工具',
          layout: [{ i: 'clock', x: 0, y: 0, w: 4, h: 4 }],
          hidden: ['clock'],
        },
      ],
      activePageId: 'page-1',
      cards: {
        weather: { type: 'weather', data: { city: '上海' } },
      },
    }
    const current: ToolsData = {
      schemaVersion: 1,
      pages: [
        {
          id: 'page-1',
          title: '工具',
          layout: [{ i: 'clock', x: 0, y: 0, w: 8, h: 4 }],
          hidden: ['clock', 'local-only'],
        },
      ],
      activePageId: 'page-1',
      cards: {
        weather: { type: 'weather', data: { city: '北京' } },
        local: { type: 'countdown', data: { title: '本地新增' } },
      },
    }
    const incoming: ToolsData = {
      schemaVersion: 1,
      pages: [
        {
          id: 'page-1',
          title: '工具',
          layout: [{ i: 'clock', x: 2, y: 1, w: 4, h: 4 }],
          hidden: ['clock', 'remote-only'],
        },
      ],
      activePageId: 'page-1',
      cards: {
        weather: { type: 'weather', data: { city: '上海' } },
        remote: { type: 'qr-code', data: { value: '远端新增' } },
      },
    }

    const merged = mergeToolsData(current, incoming, base)

    expect(merged.pages[0].layout[0]).toEqual({
      i: 'clock',
      x: 2,
      y: 1,
      w: 8,
      h: 4,
    })
    expect(merged.pages[0].hidden).toEqual([
      'clock',
      'remote-only',
      'local-only',
    ])
    expect(merged.cards.weather.data).toEqual({ city: '北京' })
    expect(Object.keys(merged.cards).sort()).toEqual([
      'local',
      'remote',
      'weather',
    ])
  })

  it('删除项不会被另一标签页的旧快照复活', () => {
    const base: ToolsData = {
      schemaVersion: 1,
      pages: [
        {
          id: 'page-1',
          layout: [],
          hidden: ['removed', 'kept'],
        },
      ],
      activePageId: 'page-1',
      cards: {},
    }
    const current: ToolsData = {
      ...base,
      pages: [{ ...base.pages[0], hidden: ['kept'] }],
    }
    const incoming: ToolsData = {
      ...base,
      pages: [{ ...base.pages[0], hidden: ['removed', 'kept', 'new'] }],
    }

    expect(mergeToolsData(current, incoming, base).pages[0].hidden).toEqual([
      'kept',
      'new',
    ])
  })
})
