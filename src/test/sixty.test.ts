import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SIXTY_API,
  normalizeFeed,
  normalizeSixtyApi,
  SIXTY_FEEDS,
  sixtyEndpoint,
} from '@/lib/api/sixty'

describe('60s API 地址', () => {
  it('空地址回退到默认实例', () => {
    expect(normalizeSixtyApi('')).toBe(DEFAULT_SIXTY_API)
    expect(normalizeSixtyApi(undefined)).toBe(DEFAULT_SIXTY_API)
    expect(normalizeSixtyApi('   ')).toBe(DEFAULT_SIXTY_API)
  })

  it('移除地址末尾多余斜杠', () => {
    expect(normalizeSixtyApi('https://api.diaomao.icu///')).toBe(DEFAULT_SIXTY_API)
    expect(normalizeSixtyApi('https://60s.example.com/')).toBe('https://60s.example.com')
  })

  it('拼接 /v2 接口路径', () => {
    expect(sixtyEndpoint(undefined, '/v2/weibo')).toBe(`${DEFAULT_SIXTY_API}/v2/weibo`)
    expect(sixtyEndpoint('https://60s.example.com', 'v2/bili')).toBe(
      'https://60s.example.com/v2/bili',
    )
  })
})

describe('资讯 feed 定义', () => {
  it('包含 60s 日报与各平台热搜', () => {
    const ids = SIXTY_FEEDS.map((feed) => feed.id)
    expect(ids).toContain('60s')
    expect(ids).toContain('weibo')
    expect(ids).toContain('zhihu')
    expect(ids).toContain('douyin')
    expect(ids).toContain('bili')
    expect(ids).toContain('baidu')
    expect(ids).toContain('rednote')
    expect(ids).toContain('toutiao')
    expect(ids).toContain('history')
    expect(ids).toContain('it')
    expect(ids).toContain('ai')
  })
})

describe('normalizeFeed', () => {
  it('归一化 60s 日报', () => {
    const result = normalizeFeed('60s', {
      date: '2026-12-01',
      news: [{ title: '第一条', link: 'https://a.com' }],
      tip: '微语',
    })
    expect(result.daily?.date).toBe('2026-12-01')
    expect(result.rows).toEqual([{ id: '0', title: '第一条', link: 'https://a.com' }])
  })

  it('兼容 60s 接口返回字符串数组的新闻', () => {
    const result = normalizeFeed('60s', {
      date: '2026-12-01',
      day_of_week: '星期二',
      lunar_date: '丙午年十月廿三',
      news: ['第一条新闻', '  ', '第二条新闻'],
      tip: '今日微语',
    })
    expect(result.daily).toMatchObject({
      date: '2026-12-01',
      day_of_week: '星期二',
      lunar_date: '丙午年十月廿三',
      tip: '今日微语',
    })
    expect(result.rows).toEqual([
      { id: '0', title: '第一条新闻', link: '' },
      { id: '1', title: '第二条新闻', link: '' },
    ])
  })

  it('归一化热搜列表并兼容 url 字段', () => {
    const result = normalizeFeed('baidu', [
      { title: '热搜', url: 'https://b.com', score_desc: '123万' },
    ])
    expect(result.rows[0]).toEqual({
      id: '0',
      title: '热搜',
      link: 'https://b.com',
      meta: '123万',
      cover: undefined,
    })
  })

  it('归一化历史上的今天', () => {
    const result = normalizeFeed('history', {
      items: [{ title: '事件', year: '1990', link: 'https://c.com' }],
    })
    expect(result.rows[0]).toMatchObject({ title: '事件', link: 'https://c.com', meta: '1990 年' })
  })

  it('归一化 AI 资讯', () => {
    const result = normalizeFeed('ai', {
      news: [{ title: 'AI 新闻', link: 'https://d.com', source: '来源' }],
    })
    expect(result.rows[0]).toMatchObject({ title: 'AI 新闻', link: 'https://d.com', meta: '来源' })
  })

  it('非数组数据返回空列表', () => {
    expect(normalizeFeed('weibo', null).rows).toEqual([])
    expect(normalizeFeed('it', {}).rows).toEqual([])
  })
})
