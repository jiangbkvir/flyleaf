import { describe, expect, it } from 'vitest'
import {
  DOUBAN_TABS,
  doubanEndpoint,
  formatDoubanRatingCount,
  normalizeDoubanMovies,
} from '@/lib/api/douban'
import { DEFAULT_SIXTY_API } from '@/lib/api/sixty'

describe('豆瓣榜单定义', () => {
  it('包含电影、剧集和综艺共 5 个接口', () => {
    expect(DOUBAN_TABS).toHaveLength(5)
    expect(DOUBAN_TABS.map((tab) => tab.path)).toEqual([
      '/v2/douban/weekly/movie',
      '/v2/douban/weekly/tv_chinese',
      '/v2/douban/weekly/tv_global',
      '/v2/douban/weekly/show_chinese',
      '/v2/douban/weekly/show_global',
    ])
  })

  it('拼接到 60s API 默认实例', () => {
    expect(doubanEndpoint(undefined, DOUBAN_TABS[0])).toBe(
      `${DEFAULT_SIXTY_API}${DOUBAN_TABS[0].path}`,
    )
    expect(doubanEndpoint('https://60s.example.com/', DOUBAN_TABS[1])).toBe(
      `https://60s.example.com${DOUBAN_TABS[1].path}`,
    )
  })
})

describe('normalizeDoubanMovies', () => {
  it('归一化榜单数据并优先使用代理封面', () => {
    const movies = normalizeDoubanMovies([
      {
        rank: 1,
        id: 37215318,
        title: ' 黑球 ',
        rating: 8.7,
        rating_count: '51812',
        card_subtitle: '2026 / 西班牙 / 剧情',
        description: '影片简介',
        cover: 'https://img.example.com/cover.jpg',
        cover_proxy: 'https://proxy.example.com/cover.jpg',
        url: 'https://movie.douban.com/subject/37215318/',
        tags: ['剧情', ' ', '悬疑'],
      },
    ])

    expect(movies).toEqual([
      {
        id: '37215318',
        rank: 1,
        title: '黑球',
        rating: 8.7,
        ratingCount: 51812,
        subtitle: '2026 / 西班牙 / 剧情',
        description: '影片简介',
        cover: 'https://proxy.example.com/cover.jpg',
        coverFallback: 'https://img.example.com/cover.jpg',
        url: 'https://movie.douban.com/subject/37215318/',
        tags: ['剧情', '悬疑'],
      },
    ])
  })

  it('代理封面非法时回退到原始封面', () => {
    const [movie] = normalizeDoubanMovies([
      {
        title: '测试影片',
        cover: 'https://img.example.com/cover.jpg',
        cover_proxy: 'javascript:alert(1)',
      },
    ])
    expect(movie.cover).toBe('https://img.example.com/cover.jpg')
    expect(movie.coverFallback).toBeUndefined()
    expect(movie.rank).toBe(1)
    expect(movie.rating).toBeUndefined()
  })

  it('过滤空标题和非对象数据', () => {
    expect(
      normalizeDoubanMovies([
        null,
        '文本',
        { title: '   ' },
        { title: '有效条目', url: 'ftp://example.com' },
      ]),
    ).toMatchObject([{ title: '有效条目', url: undefined, rank: 4 }])
  })

  it('兼容 items 包裹以及非数组数据', () => {
    expect(normalizeDoubanMovies({ items: [{ title: '条目' }] })).toHaveLength(1)
    expect(normalizeDoubanMovies(null)).toEqual([])
    expect(normalizeDoubanMovies({})).toEqual([])
  })
})

describe('formatDoubanRatingCount', () => {
  it('按万级格式化评价人数', () => {
    expect(formatDoubanRatingCount(999)).toBe('999')
    expect(formatDoubanRatingCount(10000)).toBe('1万')
    expect(formatDoubanRatingCount(51812)).toBe('5.2万')
    expect(formatDoubanRatingCount(1234567)).toBe('123.5万')
    expect(formatDoubanRatingCount(undefined)).toBe('')
  })
})
