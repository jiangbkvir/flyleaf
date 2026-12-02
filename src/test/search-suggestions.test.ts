import { describe, expect, it } from 'vitest'
import {
  SEARCH_SUGGESTION_LIMIT,
  buildSearchSuggestions,
} from '@/lib/model/bookmarks/search-suggestions'
import type { BookmarkCategory, LinkItem } from '@/types'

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

function categoryOf(links: LinkItem[], name = '工具'): BookmarkCategory {
  return {
    id: `cat-${name}`,
    name,
    order: 0,
    visible: true,
    groups: [
      {
        id: `group-${name}`,
        name: '默认',
        order: 0,
        visible: true,
        links,
      },
    ],
  }
}

describe('搜索书签联想', () => {
  it('按标题匹配且标题前缀优先', () => {
    const categories = [
      categoryOf([
        makeLink('https://example.com/github-notes', { title: 'GitHub 笔记' }),
        makeLink('https://github.com', { title: 'GitHub' }),
      ]),
    ]

    expect(buildSearchSuggestions(categories, 'git').map((item) => item.link.title)).toEqual([
      'GitHub',
      'GitHub 笔记',
    ])
  })

  it('按域名匹配', () => {
    const categories = [
      categoryOf([makeLink('https://www.vercel.com/dashboard', { title: '控制台' })]),
    ]

    expect(buildSearchSuggestions(categories, 'vercel')[0].link.title).toBe('控制台')
  })

  it('过滤隐藏分类、分组和链接', () => {
    const hiddenCategory = { ...categoryOf([makeLink('https://a.test')], '隐藏分类'), visible: false }
    const hiddenGroup = categoryOf([makeLink('https://b.test')], '隐藏分组')
    hiddenGroup.groups[0].visible = false
    const categories = [
      hiddenCategory,
      hiddenGroup,
      categoryOf([
        makeLink('https://hidden-link.test', { title: '隐藏链接', visible: false }),
        makeLink('https://visible.test', { title: '可见站点' }),
      ]),
    ]

    expect(buildSearchSuggestions(categories, 'test').map((item) => item.link.title)).toEqual([
      '可见站点',
    ])
  })

  it('相同网址只保留一条结果', () => {
    const categories = [
      categoryOf([
        makeLink('https://example.com/docs/', { title: '文档' }),
        makeLink('https://example.com/docs/#intro', { title: '文档副本' }),
      ]),
    ]

    expect(buildSearchSuggestions(categories, '文档')).toHaveLength(1)
  })

  it('最多返回 8 条', () => {
    const links = Array.from({ length: 12 }, (_, index) =>
      makeLink(`https://site-${index}.example.com`, { title: `示例站点 ${index}` }),
    )

    expect(buildSearchSuggestions([categoryOf(links)], '示例')).toHaveLength(
      SEARCH_SUGGESTION_LIMIT,
    )
  })

  it('空输入没有结果', () => {
    const categories = [categoryOf([makeLink('https://example.com', { title: '示例' })])]
    expect(buildSearchSuggestions(categories, '   ')).toEqual([])
  })
})
