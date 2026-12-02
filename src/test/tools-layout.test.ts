import { beforeEach, describe, expect, it } from 'vitest'
import {
  TOOLS_LAYOUT_KEY,
  TOOLS_COLS,
  TOOLS_MIN_H,
  TOOLS_MIN_W,
  TOOLS_ROW_GAP,
  TOOLS_ROW_HEIGHT,
  buildInitialLayout,
  cardTypeOf,
  clampLayoutItem,
  clearPageCards,
  createInstanceId,
  createPageId,
  isPointInCardMergeZone,
  isGroupItem,
  mergeLayoutItems,
  readToolsStore,
  toolsRowsHeight,
  writeToolsStore,
} from '@/lib/model/tools/layout'

describe('工具页网格布局', () => {
  it('按网格行数与间距计算卡片高度', () => {
    expect(toolsRowsHeight(0)).toBe(0)
    expect(toolsRowsHeight(1)).toBe(TOOLS_ROW_HEIGHT)
    expect(toolsRowsHeight(4)).toBe(4 * TOOLS_ROW_HEIGHT + 3 * TOOLS_ROW_GAP)
  })

  it('卡片尺寸最小为 2×2', () => {
    const item = clampLayoutItem({ i: 'a', x: 0, y: 0, w: 1, h: 1 })
    expect(item.w).toBe(TOOLS_MIN_W)
    expect(item.h).toBe(TOOLS_MIN_H)
  })

  it('只在卡片中央 50% 区域触发合并', () => {
    const rect = { left: 100, top: 100, width: 200, height: 100 }
    expect(isPointInCardMergeZone({ x: 200, y: 150 }, rect)).toBe(true)
    expect(isPointInCardMergeZone({ x: 150, y: 125 }, rect)).toBe(true)
    expect(isPointInCardMergeZone({ x: 249, y: 174 }, rect)).toBe(true)
    expect(isPointInCardMergeZone({ x: 149, y: 150 }, rect)).toBe(false)
    expect(isPointInCardMergeZone({ x: 251, y: 150 }, rect)).toBe(false)
    expect(isPointInCardMergeZone({ x: 200, y: 124 }, rect)).toBe(false)
    expect(isPointInCardMergeZone({ x: 200, y: 176 }, rect)).toBe(false)
    expect(
      isPointInCardMergeZone(
        { x: 200, y: 150 },
        { left: 100, top: 100, width: 0, height: 100 },
      ),
    ).toBe(false)
  })

  it('超出 12 列的 x 会被夹到边界内', () => {
    const item = clampLayoutItem({ i: 'a', x: 99, y: 0, w: 4, h: 3 })
    expect(item.x).toBe(TOOLS_COLS - item.w)
  })

  it('补齐缺失的卡片并追加到底部', () => {
    const layout = buildInitialLayout(
      ['a', 'b'],
      { a: { w: 4, h: 3 }, b: { w: 12, h: 4 } },
      [{ i: 'a', x: 0, y: 0, w: 4, h: 3 }],
    )
    expect(layout.map((item) => item.i)).toEqual(['a', 'b'])
    const b = layout.find((item) => item.i === 'b')
    expect(b?.y).toBe(3)
    expect(b?.w).toBe(12)
  })

  it('忽略已删除卡片 id', () => {
    const layout = buildInitialLayout(
      ['a'],
      { a: { w: 4, h: 3 } },
      [
        { i: 'a', x: 0, y: 0, w: 4, h: 3 },
        { i: 'gone', x: 0, y: 0, w: 4, h: 3 },
      ],
    )
    expect(layout.map((item) => item.i)).toEqual(['a'])
  })

  it('按需添加的卡片不会自动补进已有布局', () => {
    const layout = buildInitialLayout(
      ['a', 'optional'],
      { a: { w: 4, h: 3 }, optional: { w: 4, h: 3 } },
      [{ i: 'a', x: 0, y: 0, w: 4, h: 3 }],
      [],
      ['a'],
    )
    expect(layout.map((item) => item.i)).toEqual(['a'])
  })

  it('按需添加的卡片手动加入后会保留', () => {
    const layout = buildInitialLayout(
      ['a', 'optional'],
      { a: { w: 4, h: 3 }, optional: { w: 4, h: 3 } },
      [
        { i: 'a', x: 0, y: 0, w: 4, h: 3 },
        { i: 'optional', x: 4, y: 0, w: 4, h: 3 },
      ],
      [],
      ['a'],
    )
    expect(layout.map((item) => item.i)).toEqual(['a', 'optional'])
  })

  it('首次运行按 12 列货架排布', () => {
    const layout = buildInitialLayout(
      ['a', 'b', 'c'],
      { a: { w: 4, h: 3 }, b: { w: 4, h: 3 }, c: { w: 4, h: 3 } },
      [],
    )
    expect(layout.map((item) => [item.x, item.y])).toEqual([
      [0, 0],
      [4, 0],
      [8, 0],
    ])
  })

  it('保留同类型的多个卡片实例', () => {
    const layout = buildInitialLayout(
      ['a', 'b'],
      { a: { w: 4, h: 3 }, b: { w: 4, h: 3 } },
      [
        { i: 'a', x: 0, y: 0, w: 4, h: 3 },
        { i: 'a#2', x: 4, y: 0, w: 4, h: 3 },
        { i: 'b', x: 8, y: 0, w: 4, h: 3 },
      ],
    )
    expect(layout.map((item) => item.i)).toEqual(['a', 'a#2', 'b'])
  })

  it('隐藏的卡片类型不会在升级时自动补回', () => {
    const layout = buildInitialLayout(
      ['a', 'b'],
      { a: { w: 4, h: 3 }, b: { w: 4, h: 3 } },
      [{ i: 'a', x: 0, y: 0, w: 4, h: 3 }],
      ['b'],
    )
    expect(layout.map((item) => item.i)).toEqual(['a'])
  })

  it('保留组合卡片并过滤无效子卡片', () => {
    const layout = buildInitialLayout(
      ['a', 'b', 'c'],
      { a: { w: 4, h: 3 }, b: { w: 4, h: 3 }, c: { w: 4, h: 3 } },
      [
        {
          i: 'group#1',
          x: 0,
          y: 0,
          w: 6,
          h: 4,
          children: ['a', 'gone', 'b'],
          activeId: 'b',
        },
      ],
      [],
    )

    expect(layout).toHaveLength(2)
    expect(layout[0]).toMatchObject({
      i: 'group#1',
      children: ['a', 'b'],
      activeId: 'b',
    })
    expect(isGroupItem(layout[0])).toBe(true)
    expect(layout[1].i).toBe('c')
  })

  it('组合卡片 activeId 无效时回退到第一个子卡片', () => {
    const layout = buildInitialLayout(
      ['a', 'b'],
      { a: { w: 4, h: 3 }, b: { w: 4, h: 3 } },
      [{ i: 'group#1', x: 0, y: 0, w: 6, h: 4, children: ['a', 'b'], activeId: 'missing' }],
    )

    expect(layout[0].activeId).toBe('a')
  })

  it('两张普通卡片合并成组合卡片', () => {
    const result = mergeLayoutItems(
      [
        { i: 'a', x: 0, y: 0, w: 4, h: 3 },
        { i: 'b', x: 4, y: 0, w: 4, h: 4 },
        { i: 'c', x: 8, y: 0, w: 4, h: 3 },
      ],
      'a',
      'b',
    )
    expect(result?.layout).toHaveLength(2)
    const group = result?.layout.find((item) => isGroupItem(item))
    expect(group).toMatchObject({
      i: 'group#1',
      x: 0,
      y: 0,
      w: 4,
      h: 3,
      children: ['a', 'b'],
      activeId: 'b',
    })
    expect(result?.layout.some((item) => item.i === 'c')).toBe(true)
    expect(result?.removedGroupId).toBeUndefined()
  })

  it('组合卡片可以吸收普通卡片', () => {
    const result = mergeLayoutItems(
      [
        {
          i: 'group#1',
          x: 0,
          y: 0,
          w: 8,
          h: 4,
          children: ['a', 'b'],
          activeId: 'a',
        },
        { i: 'c', x: 8, y: 0, w: 4, h: 3 },
      ],
      'group#1',
      'c',
    )
    expect(result?.layout).toHaveLength(1)
    expect(result?.layout[0]).toMatchObject({
      i: 'group#1',
      x: 0,
      y: 0,
      w: 8,
      h: 4,
      children: ['a', 'b', 'c'],
      activeId: 'c',
    })
    expect(result?.removedGroupId).toBeUndefined()
  })

  it('普通卡片合并进组合时保留组合结构', () => {
    const result = mergeLayoutItems(
      [
        { i: 'a', x: 0, y: 0, w: 4, h: 3 },
        {
          i: 'group#1',
          x: 4,
          y: 0,
          w: 8,
          h: 4,
          children: ['b', 'c'],
          activeId: 'b',
        },
      ],
      'a',
      'group#1',
    )
    expect(result?.layout).toHaveLength(1)
    expect(result?.layout[0]).toMatchObject({
      i: 'group#1',
      x: 0,
      y: 0,
      w: 4,
      h: 3,
      children: ['b', 'c', 'a'],
      activeId: 'a',
    })
  })

  it('合并时可以使用拖动开始时记录的目标卡片矩形', () => {
    const result = mergeLayoutItems(
      [
        { i: 'a', x: 0, y: 2, w: 4, h: 3 },
        { i: 'b', x: 4, y: 0, w: 6, h: 4 },
      ],
      'b',
      'a',
      { rect: { x: 4, y: 0, w: 6, h: 4 } },
    )
    expect(result?.layout.find((item) => isGroupItem(item))).toMatchObject({
      x: 4,
      y: 0,
      w: 6,
      h: 4,
      children: ['b', 'a'],
      activeId: 'a',
    })
  })

  it('两个组合合并后清理被吸收的组合 id', () => {
    const result = mergeLayoutItems(
      [
        {
          i: 'group#1',
          x: 0,
          y: 0,
          w: 8,
          h: 4,
          children: ['a', 'b'],
          activeId: 'a',
        },
        {
          i: 'group#2',
          x: 0,
          y: 4,
          w: 8,
          h: 4,
          children: ['c', 'd'],
          activeId: 'c',
        },
      ],
      'group#1',
      'group#2',
    )
    expect(result?.layout).toHaveLength(1)
    expect(result?.layout[0]).toMatchObject({
      i: 'group#1',
      children: ['a', 'b', 'c', 'd'],
      activeId: 'd',
    })
    expect(result?.removedGroupId).toBe('group#2')
  })

  it('同一张卡片不能和自己合并', () => {
    expect(
      mergeLayoutItems([{ i: 'a', x: 0, y: 0, w: 4, h: 3 }], 'a', 'a'),
    ).toBeNull()
  })

  it('为同类型卡片生成不重复的实例 id', () => {
    expect(cardTypeOf('weather')).toBe('weather')
    expect(cardTypeOf('weather#2')).toBe('weather')
    expect(cardTypeOf('weather#9')).toBe('weather')

    expect(createInstanceId('weather', [])).toBe('weather')
    expect(createInstanceId('weather', ['weather'])).toBe('weather#2')
    expect(createInstanceId('weather', ['weather', 'weather#2'])).toBe('weather#3')
    expect(createInstanceId('weather', ['weather', 'weather#2', 'weather#4'])).toBe(
      'weather#3',
    )
  })

  it('清空当前页时保留隐藏列表，避免卡片被自动补回', () => {
    const data = {
      schemaVersion: 1 as const,
      activePageId: 'page-1',
      cards: {},
      pages: [
        {
          id: 'page-1',
          layout: [
            { i: 'weather', x: 0, y: 0, w: 4, h: 3 },
            { i: 'quote', x: 4, y: 0, w: 4, h: 3 },
          ],
          hidden: [],
        },
      ],
    }
    const result = clearPageCards(data, 'page-1', ['weather', 'quote', 'memos'])
    expect(result.pages[0].layout).toEqual([])
    expect(result.pages[0].hidden).toEqual(['weather', 'quote', 'memos'])
  })

  it('清空当前页只删除该页独占的卡片配置', () => {
    const data = {
      schemaVersion: 1 as const,
      activePageId: 'page-1',
      cards: {
        weather: { type: 'weather', data: { city: '上海' } },
        shared: { type: 'countdown', data: { items: [] } },
        other: { type: 'memos', data: {} },
      },
      pages: [
        {
          id: 'page-1',
          layout: [
            { i: 'weather', x: 0, y: 0, w: 4, h: 3 },
            { i: 'shared', x: 4, y: 0, w: 4, h: 3 },
          ],
          hidden: [],
        },
        {
          id: 'page-2',
          layout: [
            { i: 'shared', x: 0, y: 0, w: 4, h: 3 },
            { i: 'other', x: 4, y: 0, w: 4, h: 3 },
          ],
          hidden: [],
        },
      ],
    }
    const result = clearPageCards(data, 'page-1', ['weather', 'shared', 'other'])
    expect(Object.keys(result.cards).sort()).toEqual(['other', 'shared'])
    expect(result.pages[1]).toBe(data.pages[1])
    expect(result.pages[1].layout).toHaveLength(2)
  })

  it('清空组合卡片时移除组合与子卡片配置', () => {
    const data = {
      schemaVersion: 1 as const,
      activePageId: 'page-1',
      cards: {
        'group#1': { type: 'group', name: '组合', data: {} },
        weather: { type: 'weather', data: {} },
        quote: { type: 'quote', data: {} },
        other: { type: 'memos', data: {} },
      },
      pages: [
        {
          id: 'page-1',
          layout: [
            {
              i: 'group#1',
              x: 0,
              y: 0,
              w: 8,
              h: 4,
              children: ['weather', 'quote'],
              activeId: 'weather',
            },
          ],
          hidden: [],
        },
        {
          id: 'page-2',
          layout: [{ i: 'other', x: 0, y: 0, w: 4, h: 3 }],
          hidden: [],
        },
      ],
    }
    const result = clearPageCards(data, 'page-1', ['weather', 'quote', 'other'])
    expect(result.pages[0].layout).toEqual([])
    expect(result.cards).toEqual({ other: data.cards.other })
  })

  it('页面为空或不存在时不做任何改动', () => {
    const data = {
      schemaVersion: 1 as const,
      activePageId: 'page-1',
      cards: {},
      pages: [{ id: 'page-1', layout: [], hidden: [] }],
    }
    expect(clearPageCards(data, 'page-1', ['weather'])).toBe(data)
    expect(clearPageCards(data, 'missing', ['weather'])).toBe(data)
  })
})

describe('工具页存储', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('无存储时返回空', () => {
    expect(readToolsStore()).toEqual({ pages: [], activePageId: '' })
  })

  it('旧数组格式自动迁移为单页结构', () => {
    window.localStorage.setItem(
      TOOLS_LAYOUT_KEY,
      JSON.stringify([{ i: 'a', x: 0, y: 0, w: 4, h: 3 }]),
    )
    expect(readToolsStore()).toEqual({
      pages: [{ id: 'page-1', layout: [{ i: 'a', x: 0, y: 0, w: 4, h: 3 }], hidden: [] }],
      activePageId: 'page-1',
    })
  })

  it('旧单页对象格式自动迁移并保留隐藏卡片', () => {
    window.localStorage.setItem(
      TOOLS_LAYOUT_KEY,
      JSON.stringify({
        layout: [{ i: 'a', x: 0, y: 0, w: 4, h: 3 }],
        hidden: ['b'],
      }),
    )
    expect(readToolsStore()).toEqual({
      pages: [{ id: 'page-1', layout: [{ i: 'a', x: 0, y: 0, w: 4, h: 3 }], hidden: ['b'] }],
      activePageId: 'page-1',
    })
  })

  it('写入并读回多页及其标题', () => {
    const store = {
      activePageId: 'page-2',
      pages: [
        {
          id: 'page-1',
          title: '资讯',
          layout: [{ i: 'a', x: 0, y: 0, w: 4, h: 3 }],
          hidden: ['b'],
        },
        {
          id: 'page-2',
          layout: [{ i: 'b', x: 0, y: 0, w: 6, h: 4 }],
          hidden: [],
        },
      ],
    }
    writeToolsStore(store)
    expect(readToolsStore()).toEqual(store)
  })

  it('非法的当前页 id 会回退到第一页', () => {
    window.localStorage.setItem(
      TOOLS_LAYOUT_KEY,
      JSON.stringify({
        version: 2,
        pages: [{ id: 'page-a', layout: [], hidden: [] }],
        activePageId: 'missing',
      }),
    )
    expect(readToolsStore()).toEqual({
      pages: [{ id: 'page-a', layout: [], hidden: [] }],
      activePageId: 'page-a',
    })
  })

  it('为新增页面生成不重复的页面 id', () => {
    expect(createPageId([])).toBe('page-1')
    expect(createPageId(['page-1'])).toBe('page-2')
    expect(createPageId(['page-1', 'page-2'])).toBe('page-3')
    expect(createPageId(['page-1', 'page-3'])).toBe('page-2')
  })
})
