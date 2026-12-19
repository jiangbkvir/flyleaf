import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { STORAGE_KEYS } from '@/lib/storage/storage'

const source = readFileSync(
  join(process.cwd(), 'public/locale-init.js'),
  'utf8',
)

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  const getItem = vi.fn((key: string) => values.get(key) ?? null)
  const setItem = vi.fn((key: string, value: string) => {
    values.set(key, value)
  })
  return {
    getItem,
    setItem,
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() {
      return values.size
    },
    values,
  }
}

function runLocaleInit({
  pathname,
  languages,
  currentScriptSrc = 'https://nav.diaomao.icu/locale-init.js',
  initialStorage = {},
}: {
  pathname: string
  languages: string[]
  currentScriptSrc?: string
  initialStorage?: Record<string, string>
}) {
  const meta = {
    content: '',
    setAttribute: vi.fn((_name: string, value: string) => {
      meta.content = value
    }),
  }
  const boot = { textContent: '' }
  const document = {
    currentScript: currentScriptSrc ? { src: currentScriptSrc } : null,
    documentElement: { lang: '' },
    title: '',
    querySelector: vi.fn((selector: string) => {
      if (selector === 'meta[name="description"]') return meta
      if (selector === '[data-boot-status]') return boot
      return null
    }),
  }
  const window = { location: { pathname } }
  const navigator = { languages }
  const storage = memoryStorage(initialStorage)

  new Function(
    'window',
    'document',
    'navigator',
    'localStorage',
    source,
  )(window, document, navigator, storage)

  return { document, meta, boot, storage }
}

describe('首屏语言初始化脚本', () => {
  it('按浏览器语言设置 html lang、标题与说明', () => {
    const { document, meta, boot, storage } = runLocaleInit({
      pathname: '/',
      languages: ['ja-JP', 'en-US'],
    })

    expect(document.documentElement.lang).toBe('ja-JP')
    expect(document.title).toBe('Flyleaf · 今日はここから')
    expect(meta.content).toContain('パーソナルホームページ')
    expect(boot.textContent).toBe('Flyleaf を読み込み中…')
    expect(storage.values.get(STORAGE_KEYS.locale)).toBe('system')
  })

  it('旧安装存在 flyleaf 数据时迁移为简体中文', () => {
    const { document, meta, storage } = runLocaleInit({
      pathname: '/',
      languages: ['en-US'],
      initialStorage: { 'flyleaf.settings': '{}' },
    })

    expect(document.documentElement.lang).toBe('zh-CN')
    expect(document.title).toBe('扉页 Flyleaf · 你的一天，从这里翻开')
    expect(meta.content).toContain('个人导航首页')
    expect(storage.values.get(STORAGE_KEYS.locale)).toBe('zh-CN')
  })

  it('访客与扩展授权路由不读取也不持久化本机偏好', () => {
    for (const pathname of [
      '/u/alice',
      '/u/alice/tools',
      '/extension-auth',
    ]) {
      const { document, storage } = runLocaleInit({
        pathname,
        languages: ['en-US'],
        initialStorage: {
          [STORAGE_KEYS.locale]: 'ja-JP',
          'flyleaf.settings': '{}',
        },
      })

      expect(document.documentElement.lang).toBe('en-US')
      expect(storage.getItem).not.toHaveBeenCalled()
      expect(storage.setItem).not.toHaveBeenCalled()
      expect(storage.values.get(STORAGE_KEYS.locale)).toBe('ja-JP')
    }
  })

  it('静态子路径部署时按站点根路径识别工具页', () => {
    const { document, meta, storage } = runLocaleInit({
      pathname: '/flyleaf/tools',
      languages: ['zh-TW'],
      currentScriptSrc: 'https://example.com/flyleaf/locale-init.js',
      initialStorage: { [STORAGE_KEYS.locale]: 'zh-CN' },
    })

    expect(document.documentElement.lang).toBe('zh-CN')
    expect(document.title).toBe('资讯与工具 · 扉页 Flyleaf')
    expect(meta.content).toContain('热榜')
    expect(storage.values.get(STORAGE_KEYS.locale)).toBe('zh-CN')
  })

  it('未知浏览器语言回退英文', () => {
    const { document, meta, storage } = runLocaleInit({
      pathname: '/',
      languages: ['fr-FR'],
    })

    expect(document.documentElement.lang).toBe('en-US')
    expect(document.title).toBe('Flyleaf · Your day starts here')
    expect(meta.content).toContain('personal homepage')
    expect(storage.values.get(STORAGE_KEYS.locale)).toBe('system')
  })

  it('四语首屏标题、说明与载入文案均齐全', () => {
    for (const locale of ['zh-CN', 'zh-TW', 'en-US', 'ja-JP'] as const) {
      const { document, meta, boot } = runLocaleInit({
        pathname: '/',
        languages: ['fr-FR'],
        initialStorage: { [STORAGE_KEYS.locale]: locale },
      })

      expect(document.documentElement.lang, locale).toBe(locale)
      expect(document.title.trim(), locale).toBeTruthy()
      expect(meta.content.trim(), locale).toBeTruthy()
      expect(boot.textContent.trim(), locale).toBeTruthy()
    }
  })
})
