import { describe, expect, it } from 'vitest'
import {
  GLOBAL_SEED_SITES,
  SEED_SITES,
  seedSitesForLocale,
} from '@/config/seed-sites'
import { siteDataSchema } from '@/lib/storage/schema'

function linksOf(sites: typeof SEED_SITES) {
  return sites.categories.flatMap((category) =>
    category.groups.flatMap((group) => group.links),
  )
}

describe('多语言默认导航', () => {
  it('简体与繁体中文沿用中文常用站点', () => {
    expect(seedSitesForLocale('zh-CN')).toBe(SEED_SITES)
    expect(seedSitesForLocale('zh-TW')).toBe(SEED_SITES)
  })

  it('英文与日文使用面向海外用户的全球站点', () => {
    expect(seedSitesForLocale('en-US')).toBe(GLOBAL_SEED_SITES)
    expect(seedSitesForLocale('ja-JP')).toBe(GLOBAL_SEED_SITES)
    expect(GLOBAL_SEED_SITES.categories.map((category) => category.name)).toEqual([
      'Daily',
      'News',
      'Social',
      'Shopping',
      'Entertainment',
      'Learning',
      'Development',
      'AI',
      'Finance',
      'Travel',
    ])
  })

  it('全球站点通过数据 schema，链接均为 HTTPS 且没有重复', () => {
    expect(siteDataSchema.safeParse(GLOBAL_SEED_SITES).success).toBe(true)
    const links = linksOf(GLOBAL_SEED_SITES)
    expect(links).toHaveLength(120)
    expect(
      links.every((link) => new URL(link.url).protocol === 'https:'),
    ).toBe(true)
    expect(new Set(links.map((link) => link.url)).size).toBe(links.length)
  })

  it('全球站点不包含中文互联网平台', () => {
    const urls = linksOf(GLOBAL_SEED_SITES).map((link) => link.url)
    for (const host of [
      'baidu.com',
      'zhihu.com',
      'bilibili.com',
      'weibo.com',
      'qq.com',
      'taobao.com',
      'jd.com',
      'douyin.com',
      'xiaohongshu.com',
    ]) {
      expect(urls.some((url) => new URL(url).hostname.endsWith(host))).toBe(false)
    }
  })
})
