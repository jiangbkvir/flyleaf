import { describe, expect, it } from 'vitest'
import { filterPublicData, isProfilePayload } from './data'
import type { ProfilePayload, Settings, SiteData } from '../src/types'

function makePayload(): ProfilePayload {
  const settings = {
    schemaVersion: 1,
    clock: {},
    search: { engineId: 'baidu' },
    layout: { showNavOnHome: true, showFrequent: true },
    appearance: {
      wallpaper: { kind: 'official', id: 'dusk-mesh' },
      favorites: [],
    },
  } as unknown as Settings

  const sites = {
    schemaVersion: 1,
    categories: [
      {
        id: 'cat-1',
        name: '日常',
        order: 0,
        visible: true,
        groups: [
          {
            id: 'group-1',
            name: '常用',
            order: 0,
            visible: true,
            links: [
              {
                id: 'link-1',
                title: '示例站点',
                url: 'https://example.com/',
                order: 0,
                visible: true,
                visits: 9,
                lastVisitedAt: 1_700_000_000_000,
              },
            ],
          },
        ],
      },
    ],
  } as SiteData

  return {
    settings,
    sites,
    engines: [],
    board: {
      schemaVersion: 1,
      memos: [
        {
          id: 'memo-1',
          content: '私密备忘录',
          createdAt: 1,
          updatedAt: 1,
          order: 0,
        },
      ],
      todos: [
        {
          id: 'todo-1',
          text: '私密待办',
          done: false,
          createdAt: 1,
          order: 0,
        },
      ],
    },
  }
}

describe('公开主页数据过滤', () => {
  it('不公开备忘录和待办', () => {
    const result = filterPublicData(makePayload())
    expect('board' in result).toBe(false)
  })

  it('不公开书签访问统计并关闭常用', () => {
    const result = filterPublicData(makePayload())
    const link = result.sites.categories[0].groups[0].links[0]

    expect('visits' in link).toBe(false)
    expect('lastVisitedAt' in link).toBe(false)
    expect(result.settings.layout.showFrequent).toBe(false)
  })

  it('拒绝私有主页中的不安全书签和搜索模板 URL', () => {
    const invalidSite = makePayload()
    invalidSite.sites.categories[0].groups[0].links[0].url = 'javascript:alert(1)'
    expect(isProfilePayload(invalidSite)).toBe(false)

    const invalidEngine = makePayload()
    invalidEngine.engines = [{
      id: 'unsafe',
      name: 'Unsafe',
      category: '工具',
      urlTemplate: 'data:text/html,{q}',
      builtin: false,
      enabled: true,
      order: 0,
    }]
    expect(isProfilePayload(invalidEngine)).toBe(false)
  })
})
