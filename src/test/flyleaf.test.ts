import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES, ENGINE_CATEGORIES, buildSearchUrl } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { SITE } from '@/config/site'
import {
  DYNAMIC_WALLPAPERS,
  OFFICIAL_WALLPAPERS,
} from '@/config/wallpapers'
import {
  bingWallpapersSchema,
  enginesSchema,
  siteDataSchema,
  settingsSchema,
} from '@/lib/storage/schema'
import { reindexSiteData } from '@/lib/model/bookmarks/site-data'
import { formatClockDate } from '@/lib/format/date-format'
import { lunarDateText } from '@/lib/model/widgets/lunar'
import { publicProfileUrl } from '@/lib/model/share/share'
import { effectStyle } from '@/config/themes'
import { hostnameOf, initialsOf, normalizeUrl, parseDirectUrl } from '@/lib/utils'
import { isHttpUrl, isSafeIconUrl } from '../../worker/sanitize'

describe('搜索引擎', () => {
  it('内置引擎覆盖全部八个分类', () => {
    const categories = new Set(BUILTIN_ENGINES.map((engine) => engine.category))
    expect(BUILTIN_ENGINES).toHaveLength(51)
    for (const category of ENGINE_CATEGORIES) {
      expect(categories.has(category)).toBe(true)
    }
  })

  it('正确编码搜索词并替换所有占位符', () => {
    const engine = BUILTIN_ENGINES.find((item) => item.id === 'baidu')
    expect(engine).toBeDefined()
    expect(buildSearchUrl(engine!, '春日 导航')).toBe(
      'https://www.baidu.com/s?wd=%E6%98%A5%E6%97%A5%20%E5%AF%BC%E8%88%AA',
    )
  })
})

describe('工具函数', () => {
  it('规范化网址并保留协议', () => {
    expect(normalizeUrl('example.com')).toBe('https://example.com')
    expect(normalizeUrl('  https://flyleaf.app  ')).toBe('https://flyleaf.app')
    expect(normalizeUrl('')).toBe('')
  })

  it('提取主机名和中文首字', () => {
    expect(hostnameOf('https://www.example.com/path')).toBe('example.com')
    expect(hostnameOf('not a url')).toBe('')
    expect(initialsOf('扉页导航')).toBe('扉')
    expect(initialsOf('Fly Leaf')).toBe('FL')
  })

  it('识别可直接打开的网址', () => {
    expect(parseDirectUrl('example.com')).toBe('https://example.com')
    expect(parseDirectUrl('https://flyleaf.app/path?q=1')).toBe(
      'https://flyleaf.app/path?q=1',
    )
    expect(parseDirectUrl('localhost:5173')).toBe('https://localhost:5173')
    expect(parseDirectUrl('192.168.1.1')).toBe('https://192.168.1.1')
    expect(parseDirectUrl('春日 导航')).toBeNull()
    expect(parseDirectUrl('hello')).toBeNull()
  })
})

describe('公开主页 URL 安全过滤', () => {
  it('只允许 http/https 的链接和搜索模板', () => {
    expect(isHttpUrl('https://example.com/path')).toBe(true)
    expect(isHttpUrl('http://example.com')).toBe(true)
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isHttpUrl('//evil.example.com')).toBe(false)
    expect(isHttpUrl('https://user:password@example.com')).toBe(false)
    expect(isHttpUrl('https://bad host.example/path')).toBe(false)
    expect(isHttpUrl('https://example.com/\nheader')).toBe(false)
  })

  it('生成公开主页地址时不会重复末尾斜杠', () => {
    expect(publicProfileUrl('https://nav.diaomao.icu/', 'alice')).toBe(
      'https://nav.diaomao.icu/u/alice',
    )
    expect(publicProfileUrl('https://example.com/base', 'alice')).toBe(
      'https://example.com/base/u/alice',
    )
  })

  it('备份 schema 拒绝非 HTTP(S) 网址和搜索模板', () => {
    expect(siteDataSchema.safeParse({
      schemaVersion: 1,
      categories: [{
        id: 'category',
        name: '分类',
        order: 0,
        visible: true,
        groups: [{
          id: 'group',
          name: '分组',
          order: 0,
          visible: true,
          links: [{
            id: 'link',
            title: '不安全链接',
            url: 'javascript:alert(1)',
            order: 0,
            visible: true,
          }],
        }],
      }],
    }).success).toBe(false)
    expect(enginesSchema.safeParse([{
      ...BUILTIN_ENGINES[0],
      urlTemplate: 'data:text/html,{q}',
    }]).success).toBe(false)
  })

  it('图标允许站内路径和图片 data URL，拒绝脚本协议', () => {
    expect(isSafeIconUrl('https://example.com/icon.png')).toBe(true)
    expect(isSafeIconUrl('/wallpapers/icon.png')).toBe(true)
    expect(isSafeIconUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(true)
    expect(isSafeIconUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeIconUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
  })
})

describe('时钟日期', () => {
  const date = new Date(2026, 10, 30, 16, 58)

  it('按选择的格式输出日期', () => {
    expect(formatClockDate(date, 'monthDay')).toBe('11月30日')
    expect(formatClockDate(date, 'cn')).toBe('2026年11月30日')
    expect(formatClockDate(date, 'dash')).toBe('2026-11-30')
    expect(formatClockDate(date, 'slash')).toBe('2026/11/30')
    expect(formatClockDate(date, 'compact')).toBe('20261130')
    expect(formatClockDate(date, undefined)).toBe('11月30日')
  })

  it('输出农历年月日', () => {
    expect(lunarDateText(date)).toBe('丙午年 十月廿二')
  })
})

describe('数据与内置配置', () => {
  it('关于信息使用 package.json 版本号和有效项目链接', () => {
    const packageJson = JSON.parse(
      readFileSync(join(process.cwd(), 'package.json'), 'utf8'),
    ) as { version: string }

    expect(SITE.version).toBe(packageJson.version)
    expect(new URL(SITE.links.github).protocol).toBe('https:')
    expect(new URL(SITE.links.chromeWebStore).protocol).toBe('https:')
  })

  it('默认设置通过 schema 校验', () => {
    expect(settingsSchema.safeParse(DEFAULT_SETTINGS).success).toBe(true)
    expect(DEFAULT_SETTINGS.search.showEngineName).toBe(false)
    expect(DEFAULT_SETTINGS.clock.showClockFullscreenShortcut).toBe(true)
  })

  it('旧设置缺少主页全屏时钟开关时保持兼容', () => {
    const legacyClock = { ...DEFAULT_SETTINGS.clock }
    delete legacyClock.showClockFullscreenShortcut
    const parsed = settingsSchema.parse({
      ...DEFAULT_SETTINGS,
      clock: legacyClock,
    })
    expect(parsed.clock.showClockFullscreenShortcut).toBeUndefined()
  })

  it('种子网址结构完整且数量充足', () => {
    expect(siteDataSchema.safeParse(SEED_SITES).success).toBe(true)
    expect(SEED_SITES.categories.length).toBeGreaterThanOrEqual(5)
    const linkCount = SEED_SITES.categories.reduce(
      (total, category) =>
        total +
        category.groups.reduce((groupTotal, group) => groupTotal + group.links.length, 0),
      0,
    )
    expect(linkCount).toBeGreaterThanOrEqual(90)
  })

  it('旧数据中的视频分组会被迁移移除', () => {
    const migrated = reindexSiteData(SEED_SITES)
    expect(migrated.categories.flatMap((category) => category.groups).some((group) => group.name === '视频')).toBe(false)
  })

  it('官方壁纸与动态壁纸清单完整', () => {
    expect(OFFICIAL_WALLPAPERS).toHaveLength(16)
    expect(DYNAMIC_WALLPAPERS).toHaveLength(31)
    const keys = new Set(DYNAMIC_WALLPAPERS.map((item) => item.key))
    expect(keys.size).toBe(DYNAMIC_WALLPAPERS.length)
    for (const wallpaper of OFFICIAL_WALLPAPERS) {
      const file = join(process.cwd(), 'public', wallpaper.url ?? '')
      expect(() => readFileSync(file)).not.toThrow()
    }
    for (const wallpaper of DYNAMIC_WALLPAPERS) {
      const video = join(process.cwd(), 'public', wallpaper.url ?? '')
      const poster = join(process.cwd(), 'public', wallpaper.poster ?? '')
      expect(existsSync(video)).toBe(true)
      expect(existsSync(poster)).toBe(true)
      expect(statSync(video).size).toBeGreaterThan(0)
      expect(statSync(poster).size).toBeGreaterThan(0)
    }
  })

  it('背景效果只提供纯色壁纸的叠层，不生成独立渐变壁纸', () => {
    expect(effectStyle('none', '#5DB31F')).toEqual({})
    for (const effect of ['soft', 'aurora', 'dusk', 'diffuse', 'paper'] as const) {
      const style = effectStyle(effect, '#5DB31F')
      expect(style.backgroundColor).toBeUndefined()
      expect(style.backgroundImage).toContain('radial-gradient')
      expect(style.backgroundImage).not.toContain('linear-gradient')
    }
  })

  it('必应快照包含 8 条合法数据', () => {
    const raw = readFileSync(
      join(process.cwd(), 'public', 'data', 'bing-wallpapers.json'),
      'utf8',
    )
    const parsed = bingWallpapersSchema.safeParse(JSON.parse(raw))
    expect(parsed.success).toBe(true)
    expect(parsed.success ? parsed.data.length : 0).toBe(8)
  })
})
