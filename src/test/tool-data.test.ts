import { describe, expect, it } from 'vitest'
import { normalizeToolsData } from '@/features/tools/tool-data'

describe('工具数据规范化', () => {
  it('非法数据返回空结构', () => {
    expect(normalizeToolsData(null)).toEqual({
      schemaVersion: 1,
      pages: [],
      activePageId: '',
      cards: {},
    })
    expect(normalizeToolsData('bad')).toEqual({
      schemaVersion: 1,
      pages: [],
      activePageId: '',
      cards: {},
    })
  })

  it('修复重复页面 ID 并回退到第一个页面', () => {
    const data = normalizeToolsData({
      schemaVersion: 1,
      pages: [
        { id: 'page', layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], hidden: [] },
        { id: 'page', layout: [{ i: 'b', x: 2, y: 0, w: 2, h: 2 }], hidden: [] },
      ],
      activePageId: 'missing',
      cards: { a: { type: 'weather', data: { city: '北京' } } },
    })

    expect(data.pages.map((page) => page.id)).toEqual(['page', 'page-2'])
    expect(data.activePageId).toBe('page')
  })

  it('补齐缺失布局字段并过滤无效卡片', () => {
    const data = normalizeToolsData({
      pages: [
        {
          layout: [
            { i: 'weather' },
            { i: '' },
            { x: 1, y: 1, w: 2, h: 2 },
          ],
          hidden: ['ghost', 3],
        },
      ],
      activePageId: 'page-1',
      cards: {
        weather: { type: 'weather', data: { city: '上海' } },
        broken: { type: '', data: {} },
        empty: {},
      },
    })

    expect(data.pages[0].layout).toEqual([{ i: 'weather', x: 0, y: 0, w: 4, h: 3 }])
    expect(data.pages[0].hidden).toEqual(['ghost'])
    expect(Object.keys(data.cards)).toEqual(['weather'])
  })

  it('没有页面时仍保留卡片配置', () => {
    const data = normalizeToolsData({
      pages: [],
      activePageId: 'page-1',
      cards: { weather: { type: 'weather', data: { city: '广州' } } },
    })

    expect(data.pages).toEqual([])
    expect(data.activePageId).toBe('')
    expect(data.cards.weather).toEqual({ type: 'weather', data: { city: '广州' } })
  })

  it('保留组合卡片布局和卡片名称', () => {
    const data = normalizeToolsData({
      schemaVersion: 1,
      activePageId: 'page-1',
      pages: [
        {
          id: 'page-1',
          layout: [
            {
              i: 'group#1',
              x: 0,
              y: 0,
              w: 6,
              h: 4,
              children: ['weather#1', 'cron#1'],
              activeId: 'cron#1',
            },
          ],
          hidden: [],
        },
      ],
      cards: {
        'group#1': { type: 'group', name: '我的组合', data: {} },
        'cron#1': { type: 'cron', name: '定时任务', data: { parts: ['*', '*', '*', '*', '*'] } },
      },
    })

    expect(data.pages[0].layout[0]).toMatchObject({
      i: 'group#1',
      children: ['weather#1', 'cron#1'],
      activeId: 'cron#1',
    })
    expect(data.cards['group#1']).toEqual({ type: 'group', name: '我的组合', data: {} })
    expect(data.cards['cron#1'].name).toBe('定时任务')
  })
})
