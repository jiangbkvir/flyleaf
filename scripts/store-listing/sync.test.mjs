// @vitest-environment node

import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  LOCALE_ALIASES,
  localeAliases,
  normalizeDescription,
  parseArgs,
  resolveLocales,
  screenshotFiles,
} from './sync.mjs'

const listing = {
  locales: Object.fromEntries(
    Object.keys(LOCALE_ALIASES).map((locale) => [
      locale,
      {
        displayName: LOCALE_ALIASES[locale][0],
        screenshots: [`screenshots/${locale}-01.png`],
      },
    ]),
  ),
}

describe('Chrome 商店资料同步参数', () => {
  it('默认只读且支持覆盖语言与超时', () => {
    expect(parseArgs([])).toMatchObject({
      apply: false,
      locale: '',
      profile: '.cache/cws-dashboard',
      loginTimeoutMs: 600_000,
      timeoutMs: 45_000,
    })
    expect(
      parseArgs([
        '--apply',
        '--locale',
        'en-US,ja-JP',
        '--profile',
        '.cache/test-profile',
        '--login-timeout',
        '120000',
      ]),
    ).toMatchObject({
      apply: true,
      locale: 'en-US,ja-JP',
      profile: '.cache/test-profile',
      loginTimeoutMs: 120_000,
    })
  })

  it('拒绝非法参数与未知语言', () => {
    expect(() => parseArgs(['--timeout', '0'])).toThrow('--timeout 必须是正整数')
    expect(() => resolveLocales(listing, 'fr-FR')).toThrow('不支持的语言')
  })

  it('按声明顺序选择语言并去重', () => {
    expect(resolveLocales(listing, 'ja-JP,zh-CN,ja-JP')).toEqual([
      'ja-JP',
      'zh-CN',
    ])
    expect(resolveLocales(listing, '')).toEqual([
      'zh-CN',
      'zh-TW',
      'en-US',
      'ja-JP',
    ])
  })
})

describe('Chrome 商店资料同步数据', () => {
  it('解析对应语言截图并消除换行差异', () => {
    const listingPath = path.resolve('/tmp/store/listing.json')
    expect(
      screenshotFiles(listingPath, listing.locales['en-US']),
    ).toEqual([path.resolve('/tmp/store/screenshots/en-US-01.png')])
    expect(normalizeDescription('第一行\r\n第二行\r\n')).toBe(
      '第一行\n第二行',
    )
  })

  it('语言选择器包含后台显示名与本地别名', () => {
    expect(
      localeAliases('zh-TW', listing.locales['zh-TW']),
    ).toEqual(expect.arrayContaining(['Chinese (Traditional)', 'zh-TW', 'zh_TW']))
    expect(localeAliases('ja-JP', listing.locales['ja-JP'])).toEqual(
      expect.arrayContaining(['Japanese', 'ja-JP', 'ja']),
    )
  })
})
