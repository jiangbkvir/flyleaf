import { describe, expect, it } from 'vitest'
import {
  FREQUENT_LINK_LIMIT,
  applyLinkPatch,
  buildFrequentLinks,
  canonicalLinkKey,
  recordLinkVisitInSites,
} from '@/lib/model/bookmarks/frequent-links'
import type { BookmarkCategory, LinkItem, SiteData } from '@/types'

let id = 0

function makeLink(url: string, options: Partial<LinkItem> = {}): LinkItem {
  id += 1
  return {
    id: `link-${id}`,
    title: `站点 ${id}`,
    url,
    order: id,
    visible: true,
    ...options,
  }
}

function makeSites(links: LinkItem[]): SiteData {
  return {
    schemaVersion: 1,
    categories: [
      {
        id: 'cat-1',
        name: '常用',
        order: 0,
        visible: true,
        groups: [{ id: 'group-1', name: '默认', order: 0, visible: true, links }],
      },
    ],
  }
}

function categoryOf(links: LinkItem[], id = 'cat'): BookmarkCategory {
  return {
    id,
    name: id,
    order: 0,
    visible: true,
    groups: [{ id: `${id}-group`, name: '默认', order: 0, visible: true, links }],
  }
}

describe('常用链接聚合', () => {
  it('规范化 URL 时忽略末尾斜杠和锚点', () => {
    expect(canonicalLinkKey('https://Example.com/path/#top')).toBe(
      canonicalLinkKey('https://example.com/path'),
    )
    expect(canonicalLinkKey('example.com/docs/')).toBe('https://example.com/docs')
  })

  it('按 URL 合并重复条目，一次点击只累计一次', () => {
    const sites = makeSites([
      makeLink('https://example.com/a', { visits: 2 }),
      makeLink('https://example.com/a/#section', { visits: 3 }),
    ])
    expect(buildFrequentLinks(sites.categories)[0].visits).toBe(5)

    const target = sites.categories[0].groups[0].links[1]
    const visited = recordLinkVisitInSites(sites, target, 1_000)
    const links = visited.categories[0].groups[0].links

    expect(links[0].visits).toBe(2)
    expect(links[1].visits).toBe(4)
    expect(links[1].lastVisitedAt).toBe(1_000)

    const frequent = buildFrequentLinks(visited.categories)
    expect(frequent).toHaveLength(1)
    expect(frequent[0].visits).toBe(6)
  })

  it('按访问次数降序、最近访问时间降序排序', () => {
    const categories = [
      categoryOf(
        [
          makeLink('https://a.example.com', { visits: 2, lastVisitedAt: 100 }),
          makeLink('https://b.example.com', { visits: 7, lastVisitedAt: 200 }),
          makeLink('https://c.example.com', { visits: 7, lastVisitedAt: 300 }),
        ],
        'cat-1',
      ),
    ]

    expect(buildFrequentLinks(categories).map((item) => item.link.url)).toEqual([
      'https://c.example.com',
      'https://b.example.com',
      'https://a.example.com',
    ])
  })

  it('忽略隐藏分类、分组、链接以及没有访问记录的网址', () => {
    const hiddenCategory: BookmarkCategory = {
      ...categoryOf([makeLink('https://hidden-cat.example.com', { visits: 9 })], 'hidden-cat'),
      visible: false,
    }
    const hiddenGroup = categoryOf([], 'hidden-group')
    hiddenGroup.groups[0].visible = false
    hiddenGroup.groups[0].links = [makeLink('https://hidden-group.example.com', { visits: 8 })]

    const categories = [
      hiddenCategory,
      hiddenGroup,
      categoryOf(
        [
          makeLink('https://hidden-link.example.com', { visits: 6, visible: false }),
          makeLink('https://never-visited.example.com'),
          makeLink('https://visible.example.com', { visits: 1 }),
        ],
        'visible',
      ),
    ]

    expect(buildFrequentLinks(categories).map((item) => item.link.url)).toEqual([
      'https://visible.example.com',
    ])
  })

  it('最多返回 12 条', () => {
    const links = Array.from({ length: 15 }, (_, index) =>
      makeLink(`https://site-${index}.example.com`, { visits: index + 1 }),
    )
    const frequent = buildFrequentLinks([categoryOf(links)])

    expect(frequent).toHaveLength(FREQUENT_LINK_LIMIT)
    expect(frequent[0].visits).toBe(15)
  })

  it('没有访问记录时返回空列表，兼容旧数据', () => {
    const categories = [categoryOf([makeLink('https://legacy.example.com')])]
    expect(buildFrequentLinks(categories)).toEqual([])
  })

  it('修改网址后重置统计，仅修改标题时保留统计', () => {
    const link = makeLink('https://old.example.com', { visits: 5, lastVisitedAt: 123 })
    const renamed = applyLinkPatch(link, { title: '新标题' })
    expect(renamed.visits).toBe(5)
    expect(renamed.lastVisitedAt).toBe(123)

    const changed = applyLinkPatch(link, { url: 'https://new.example.com' })
    expect(changed.visits).toBe(0)
    expect(changed.lastVisitedAt).toBeUndefined()
  })
})
