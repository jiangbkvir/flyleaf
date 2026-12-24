import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { MessageTree } from '@/lib/i18n'
import { createI18nRuntime, SUPPORTED_LOCALES } from '@/lib/i18n'
import type { SupportedLocale } from '@/types'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { ACCENT_PRESETS, BACKGROUND_EFFECTS } from '@/config/themes'
import {
  COLOR_WALLPAPERS,
  DYNAMIC_WALLPAPERS,
  OFFICIAL_WALLPAPERS,
} from '@/config/wallpapers'
import enUS from '@/lib/i18n/messages/en-US'
import jaJP from '@/lib/i18n/messages/ja-JP'
import zhCN from '@/lib/i18n/messages/zh-CN'
import zhTW from '@/lib/i18n/messages/zh-TW'
import { SEED_CATEGORY_KEYS } from '@/lib/model/bookmarks/site-display'
import { pageLabel } from '@/lib/model/tools/page-label'
import { WIDGET_IDS } from '@/widgets/registry'

const widgetModules = import.meta.glob<{ default: MessageTree }>(
  '../widgets/components/*/i18n/*.ts',
  { eager: true },
)

const PLURAL_CATEGORIES = new Set([
  'zero',
  'one',
  'two',
  'few',
  'many',
  'other',
])

interface MessageLeaf {
  plural: boolean
  templates: Record<string, string>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPluralForms(value: Record<string, unknown>): boolean {
  return (
    typeof value.other === 'string' &&
    Object.keys(value).every((key) => PLURAL_CATEGORIES.has(key))
  )
}

function flattenMessages(tree: MessageTree): Map<string, MessageLeaf> {
  const leaves = new Map<string, MessageLeaf>()

  function visit(node: Record<string, unknown>, prefix: string) {
    for (const [key, value] of Object.entries(node)) {
      const path = prefix ? `${prefix}.${key}` : key
      if (typeof value === 'string') {
        leaves.set(path, { plural: false, templates: { default: value } })
      } else if (isRecord(value) && isPluralForms(value)) {
        leaves.set(path, {
          plural: true,
          templates: Object.fromEntries(
            Object.entries(value).map(([category, template]) => [
              category,
              String(template),
            ]),
          ),
        })
      } else if (isRecord(value)) {
        visit(value, path)
      }
    }
  }

  visit(tree, '')
  return leaves
}

function placeholders(template: string): string[] {
  return [...template.matchAll(/\{(\w+)\}/g)]
    .map((match) => match[1])
    .sort()
}

function expectSameMessageShape(
  label: string,
  base: MessageTree,
  translated: MessageTree,
) {
  const baseLeaves = flattenMessages(base)
  const translatedLeaves = flattenMessages(translated)

  expect(
    [...translatedLeaves.keys()].sort(),
    `${label} key 结构`,
  ).toEqual([...baseLeaves.keys()].sort())

  for (const [path, baseLeaf] of baseLeaves) {
    const translatedLeaf = translatedLeaves.get(path)
    expect(translatedLeaf, `${label} ${path}`).toBeDefined()
    if (!translatedLeaf) continue
    expect(translatedLeaf.plural, `${label} ${path} 复数形态`).toBe(
      baseLeaf.plural,
    )
    expect(
      Object.keys(translatedLeaf.templates).sort(),
      `${label} ${path} 复数类别`,
    ).toEqual(Object.keys(baseLeaf.templates).sort())
    for (const [category, template] of Object.entries(baseLeaf.templates)) {
      expect(
        placeholders(translatedLeaf.templates[category] ?? ''),
        `${label} ${path}.${category} 占位符`,
      ).toEqual(placeholders(template))
    }
  }
}

function readMessage(tree: MessageTree, path: string): string | undefined {
  let current: unknown = tree
  for (const part of path.split('.')) {
    if (!isRecord(current)) return undefined
    current = current[part]
  }
  return typeof current === 'string' ? current : undefined
}

function expectNonEmptyMessages(label: string, tree: MessageTree) {
  const leaves = flattenMessages(tree)
  expect(leaves.size, `${label} 文案数量`).toBeGreaterThan(0)
  for (const [path, leaf] of leaves) {
    for (const [category, template] of Object.entries(leaf.templates)) {
      expect(
        template.trim(),
        `${label} ${path}.${category} 文案`,
      ).toBeTruthy()
    }
  }
}

function widgetLocaleModules() {
  const modules = new Map<
    string,
    Map<SupportedLocale, MessageTree>
  >()
  for (const [path, module] of Object.entries(widgetModules)) {
    const match =
      /^\.\.\/widgets\/components\/([^/]+)\/i18n\/([a-z]{2}-[A-Z]{2})\.ts$/.exec(
        path,
      )
    if (!match) continue
    const [, widgetId, locale] = match
    if (!SUPPORTED_LOCALES.includes(locale as SupportedLocale)) continue
    const byLocale = modules.get(widgetId) ?? new Map()
    byLocale.set(locale as SupportedLocale, module.default)
    modules.set(widgetId, byLocale)
  }
  return modules
}

const coreMessages: Record<SupportedLocale, MessageTree> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  'en-US': enUS,
  'ja-JP': jaJP,
}

const COLOR_WALLPAPER_IDS: Record<string, string> = {
  '#5db31f': 'lime',
  '#ff5b1f': 'orange',
  '#e89b0c': 'amber',
  '#ec4466': 'rose',
  '#8b5cf6': 'violet',
  '#2f7bf6': 'ocean',
  '#0fa595': 'teal',
  '#f2efe8': 'mist',
  '#2b2e33': 'graphite',
  '#dce7ea': 'salt',
}

const OFFICIAL_TAG_IDS: Record<string, string> = {
  山川: 'landscape',
  湖泊: 'lake',
  海岸: 'coast',
  森林: 'forest',
  荒漠: 'desert',
  雪景: 'snow',
  秋色: 'autumn',
  星空: 'starry',
  抽象: 'abstract',
  极简: 'minimal',
}

function expectDisplayMessage(
  locale: SupportedLocale,
  key: string,
  label: string,
) {
  expect(
    readMessage(coreMessages[locale], key)?.trim(),
    `${locale} ${label} (${key})`,
  ).toBeTruthy()
}

describe('核心语言包契约', () => {
  it('四语 key、占位符与复数类别保持一致', () => {
    for (const locale of SUPPORTED_LOCALES) {
      if (locale === 'zh-CN') continue
      expectSameMessageShape(locale, zhCN, coreMessages[locale])
    }
  })

  it('四语所有文案模板均非空', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expectNonEmptyMessages(locale, coreMessages[locale])
    }
  })

  it('工具页默认标题、页码与页脚四语均非空', () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const key of [
        'tools.defaultPages.work',
        'tools.defaultPages.info',
        'common.pageNumber',
        'toolsPage.footer',
      ]) {
        expectDisplayMessage(locale, key, '工具页文案')
      }
    }
  })
})

describe('对外文案数据归属契约', () => {
  const misleadingOwnership =
    /Cloudflare\s*(?:account|账户|帳戶|アカウント)/iu
  const implementationDetails =
    /(?:\bD1\b|\bR2\b|localStorage|IndexedDB)/iu

  it('四语公共文案不把云端服务描述为用户 Cloudflare 账户或暴露存储实现', () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const [path, leaf] of flattenMessages(coreMessages[locale])) {
        for (const template of Object.values(leaf.templates)) {
          expect(template, `${locale} ${path}`).not.toMatch(
            misleadingOwnership,
          )
          expect(template, `${locale} ${path}`).not.toMatch(
            implementationDetails,
          )
        }
      }
    }
  })

  it('四语商店资料使用扉页云端服务表述且不暴露存储实现', () => {
    const listing = JSON.parse(
      readFileSync(join(process.cwd(), 'store/listing.json'), 'utf8'),
    ) as {
      locales: Record<
        string,
        { summary?: string; description?: string }
      >
    }

    for (const locale of SUPPORTED_LOCALES) {
      const entry = listing.locales[locale]
      expect(entry, locale).toBeDefined()
      for (const field of ['summary', 'description'] as const) {
        const value = entry?.[field] ?? ''
        expect(value.trim(), `${locale} ${field}`).toBeTruthy()
        expect(value, `${locale} ${field}`).not.toMatch(misleadingOwnership)
        expect(value, `${locale} ${field}`).not.toMatch(
          implementationDetails,
        )
      }
    }
  })
})

describe('工具页标题显示契约', () => {
  const en = createI18nRuntime('en-US', enUS)
  const zhTWRuntime = createI18nRuntime('zh-TW', zhTW)

  it('旧版默认标题按当前语言显示', () => {
    expect(
      pageLabel(
        { id: 'page-1', title: '工作页', layout: [], hidden: [] },
        0,
        en,
      ),
    ).toBe('Work page')
    expect(
      pageLabel(
        { id: 'page-2', title: '资讯页', layout: [], hidden: [] },
        1,
        zhTWRuntime,
      ),
    ).toBe('資訊頁')
  })

  it('自定义标题与缺省页码遵循既有优先级', () => {
    expect(
      pageLabel(
        { id: 'page-1', title: '项目看板', layout: [], hidden: [] },
        0,
        en,
      ),
    ).toBe('项目看板')
    expect(
      pageLabel({ id: 'page-3', layout: [], hidden: [] }, 2, en),
    ).toBe('Page 3')
  })
})

describe('稳定数据展示翻译覆盖', () => {
  it('种子书签分类、分组与链接在四语中都有显示键', () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const category of SEED_SITES.categories) {
        const key = SEED_CATEGORY_KEYS[category.id]
        expect(key, category.id).toBeTruthy()
        if (key) {
          expectDisplayMessage(
            locale,
            `seedSites.categories.${key}`,
            category.id,
          )
        }
        for (const group of category.groups) {
          expectDisplayMessage(
            locale,
            `seedSites.groups.${group.id}`,
            group.id,
          )
          for (const link of group.links) {
            expectDisplayMessage(
              locale,
              `seedSites.links.${link.id}`,
              link.id,
            )
          }
        }
      }
    }
  })

  it('内置搜索引擎在四语中都有显示名称', () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const engine of BUILTIN_ENGINES) {
        expectDisplayMessage(
          locale,
          `searchEngines.${engine.id}`,
          engine.id,
        )
      }
    }
  })

  it('官方、动态、纯色壁纸与背景效果在四语中都有显示键', () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const item of OFFICIAL_WALLPAPERS) {
        expectDisplayMessage(
          locale,
          `wallpaper.official.items.${item.id}.title`,
          item.id,
        )
        const tagId = item.tag ? OFFICIAL_TAG_IDS[item.tag] : undefined
        expect(tagId, item.id).toBeTruthy()
        if (tagId) {
          expectDisplayMessage(
            locale,
            `wallpaper.official.tags.${tagId}`,
            item.id,
          )
        }
      }
      for (const item of DYNAMIC_WALLPAPERS) {
        expectDisplayMessage(
          locale,
          'wallpaper.dynamic.itemTitle',
          item.id,
        )
      }
      for (const item of COLOR_WALLPAPERS) {
        const colorId = item.color
          ? COLOR_WALLPAPER_IDS[item.color.toLowerCase()]
          : undefined
        expect(colorId, item.title).toBeTruthy()
        if (colorId) {
          expectDisplayMessage(
            locale,
            `wallpaper.color.names.${colorId}`,
            item.title,
          )
        }
      }
      for (const preset of ACCENT_PRESETS) {
        expectDisplayMessage(
          locale,
          `wallpaper.color.names.${preset.id}`,
          preset.id,
        )
      }
      for (const effect of BACKGROUND_EFFECTS) {
        expectDisplayMessage(
          locale,
          `wallpaper.backgroundEffects.${effect.id}`,
          effect.id,
        )
        expectDisplayMessage(
          locale,
          `wallpaper.backgroundEffectDescriptions.${effect.id}`,
          effect.id,
        )
      }
    }
  })
})

describe('官方壁纸静态资源契约', () => {
  it('SVG 标题与生成脚本、英文语言包保持一致且不含中文', () => {
    const script = readFileSync(
      join(process.cwd(), 'scripts/generate-wallpapers.mjs'),
      'utf8',
    )
    const scriptTitles = new Map(
      [...script.matchAll(/'([a-z0-9-]+)':\s*'([^']+)'/g)].map(
        ([, id, title]) => [id, title],
      ),
    )

    for (const wallpaper of OFFICIAL_WALLPAPERS) {
      const svg = readFileSync(
        join(process.cwd(), 'public', wallpaper.url ?? ''),
        'utf8',
      )
      const title = /<title>([^<]+)<\/title>/.exec(svg)?.[1]
      expect(title, wallpaper.id).toBeTruthy()
      expect(title, wallpaper.id).toBe(scriptTitles.get(wallpaper.id))
      expect(title, wallpaper.id).not.toMatch(/[\u3400-\u9fff]/)
      expect(title, wallpaper.id).toBe(
        readMessage(
          coreMessages['en-US'],
          `wallpaper.official.items.${wallpaper.id}.title`,
        ),
      )
    }
  })
})

describe('小组件语言包契约', () => {
  const modules = widgetLocaleModules()

  it('每个小组件都有独立四语包', () => {
    expect([...modules.keys()].sort()).toEqual([...WIDGET_IDS].sort())
    for (const widgetId of WIDGET_IDS) {
      const packs = modules.get(widgetId)
      expect(packs, widgetId).toBeDefined()
      expect([...(packs?.keys() ?? [])].sort(), widgetId).toEqual(
        [...SUPPORTED_LOCALES].sort(),
      )
    }
  })

  it('四语 key 不允许缺失或多余，占位符与复数类别保持一致', () => {
    for (const widgetId of WIDGET_IDS) {
      const packs = modules.get(widgetId)
      if (!packs) continue
      const base = packs.get('zh-CN')
      expect(base, `${widgetId} zh-CN`).toBeDefined()
      if (!base) continue
      for (const locale of SUPPORTED_LOCALES) {
        if (locale === 'zh-CN') continue
        const translated = packs.get(locale)
        expect(translated, `${widgetId} ${locale}`).toBeDefined()
        if (translated) {
          expectSameMessageShape(`${widgetId} ${locale}`, base, translated)
        }
      }
    }
  })

  it('每个小组件的标题与描述四语均非空', () => {
    for (const widgetId of WIDGET_IDS) {
      const packs = modules.get(widgetId)
      for (const locale of SUPPORTED_LOCALES) {
        const pack = packs?.get(locale)
        expect(pack, `${widgetId} ${locale}`).toBeDefined()
        if (!pack) continue
        for (const key of ['meta.title', 'meta.description']) {
          const value = readMessage(pack, key)
          expect(value?.trim(), `${widgetId} ${locale} ${key}`).toBeTruthy()
        }
      }
    }
  })

  it('四语所有小组件文案模板均非空', () => {
    for (const [widgetId, packs] of modules) {
      for (const locale of SUPPORTED_LOCALES) {
        const pack = packs.get(locale)
        expect(pack, `${widgetId} ${locale}`).toBeDefined()
        if (pack) expectNonEmptyMessages(`${widgetId} ${locale}`, pack)
      }
    }
  })

  it('天气十个预设城市四语均非空', () => {
    const packs = modules.get('weather')
    expect(packs, 'weather').toBeDefined()
    for (const locale of SUPPORTED_LOCALES) {
      const pack = packs?.get(locale)
      expect(pack, `weather ${locale}`).toBeDefined()
      if (!pack) continue
      for (let index = 1; index <= 10; index += 1) {
        const key = `cities.city${index}`
        expect(
          readMessage(pack, key)?.trim(),
          `weather ${locale} ${key}`,
        ).toBeTruthy()
      }
    }
  })
})

describe('浏览器扩展语言包契约', () => {
  const localeFolders = ['en', 'zh_CN', 'zh_TW', 'ja'] as const
  const messages = new Map(
    localeFolders.map((locale) => [
      locale,
      JSON.parse(
        readFileSync(
          join(process.cwd(), 'extension', '_locales', locale, 'messages.json'),
          'utf8',
        ),
      ) as Record<string, { message: string }>,
    ]),
  )

  it('manifest 的 __MSG_*__ 引用都有定义', () => {
    const manifest = readFileSync(
      join(process.cwd(), 'extension/manifest.json'),
      'utf8',
    )
    const references = [
      ...manifest.matchAll(/__MSG_([A-Za-z0-9_]+)__/g),
    ].map((match) => match[1])
    const english = messages.get('en') ?? {}

    expect(references.length).toBeGreaterThan(0)
    for (const key of references) {
      expect(english[key]?.message, key).toBeTruthy()
    }
  })

  it('四语 key 一致且文案非空', () => {
    const englishKeys = Object.keys(messages.get('en') ?? {}).sort()
    expect(englishKeys.length).toBeGreaterThan(0)
    for (const locale of localeFolders) {
      const catalog = messages.get(locale) ?? {}
      expect(Object.keys(catalog).sort(), locale).toEqual(englishKeys)
      for (const key of englishKeys) {
        expect(catalog[key]?.message.trim(), `${locale} ${key}`).toBeTruthy()
      }
    }
  })
})
