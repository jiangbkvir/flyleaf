import { afterEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_LOCALE,
  matchLocale,
  resolveBrowserLocale,
  resolveLocale,
  translateMessage,
} from '@/lib/i18n'
import {
  initializeLocalePreference,
  readLocalePreference,
  writeLocalePreference,
} from '@/lib/storage/locale'
import { resetLocalData, STORAGE_KEYS } from '@/lib/storage/storage'

afterEach(() => {
  window.localStorage.clear()
})

describe('i18n 语言匹配与格式化', () => {
  it('匹配支持的语言并回退到英文', () => {
    expect(matchLocale('zh')).toBe('zh-CN')
    expect(matchLocale('zh_Hans_CN')).toBe('zh-CN')
    expect(matchLocale('zh-HK')).toBe('zh-TW')
    expect(matchLocale('zh-Hant')).toBe('zh-TW')
    expect(matchLocale('ja-JP')).toBe('ja-JP')
    expect(matchLocale('en-GB')).toBe('en-US')
    expect(matchLocale('fr-FR')).toBeNull()
    expect(resolveBrowserLocale(['fr-FR', 'ja-JP'])).toBe('ja-JP')
    expect(resolveBrowserLocale(['fr-FR'])).toBe(DEFAULT_LOCALE)
    expect(resolveLocale('system', ['de-DE', 'zh-TW'])).toBe('zh-TW')
    expect(resolveLocale('zh-CN', ['en-US'])).toBe('zh-CN')
  })

  it('支持嵌套 key、插值与 Intl 复数', () => {
    const messages = {
      nested: { label: '第 {page} 页' },
      files: {
        one: '{count} 个文件',
        other: '{count} 个文件',
      },
    }
    expect(translateMessage(messages, 'nested.label', 'zh-CN', { page: 3 })).toBe(
      '第 3 页',
    )
    expect(translateMessage(messages, 'files', 'en-US', { count: 1 })).toBe(
      '1 个文件',
    )
    expect(translateMessage(messages, 'missing', 'zh-CN')).toBe('missing')
  })
})

describe('语言偏好持久化', () => {
  it('新安装默认跟随浏览器，已有数据的旧安装迁移为简体中文', () => {
    expect(initializeLocalePreference()).toBe('system')
    expect(readLocalePreference()).toBe('system')

    window.localStorage.clear()
    window.localStorage.setItem(STORAGE_KEYS.settings, '{}')
    expect(initializeLocalePreference()).toBe('zh-CN')
    expect(readLocalePreference()).toBe('zh-CN')
  })

  it('访客路由不读取本机已有语言与旧安装数据', () => {
    window.localStorage.setItem(STORAGE_KEYS.settings, '{}')
    writeLocalePreference('ja-JP')
    expect(
      initializeLocalePreference({ persist: false, readStored: false }),
    ).toBe('system')
    expect(readLocalePreference()).toBe('ja-JP')
  })

  it('重置本地数据时保留语言偏好', () => {
    writeLocalePreference('en-US')
    window.localStorage.setItem(STORAGE_KEYS.settings, '{}')
    resetLocalData()
    expect(readLocalePreference()).toBe('en-US')
    expect(window.localStorage.getItem(STORAGE_KEYS.settings)).toBeNull()
  })
})
