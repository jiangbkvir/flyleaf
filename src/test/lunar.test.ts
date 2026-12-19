import { describe, expect, it } from 'vitest'
import {
  formatLunarDate,
  getLunarDateParts,
} from '@/lib/model/widgets/lunar'
import { translateMessage } from '@/lib/i18n'
import type { MessageTree, TranslationParams } from '@/lib/i18n'
import type { SupportedLocale } from '@/types'
import enUS from '@/lib/i18n/messages/en-US'
import jaJP from '@/lib/i18n/messages/ja-JP'
import zhCN from '@/lib/i18n/messages/zh-CN'
import zhTW from '@/lib/i18n/messages/zh-TW'

const messages: Record<SupportedLocale, MessageTree> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  'en-US': enUS,
  'ja-JP': jaJP,
}

const keys = {
  named: 'clock.lunarDateNamed',
  numeric: 'clock.lunarDateNumeric',
}

function format(locale: SupportedLocale) {
  const parts = getLunarDateParts(new Date(2026, 10, 30))
  expect(parts, locale).not.toBeNull()
  if (!parts) return ''
  return formatLunarDate(
    parts,
    locale,
    (key: string, params?: TranslationParams) =>
      translateMessage(messages[locale], key, locale, params),
    keys,
  )
}

describe('农历日期解析', () => {
  it('解析丙午年十月廿二', () => {
    expect(getLunarDateParts(new Date(2026, 10, 30))).toMatchObject({
      relatedYear: 2026,
      yearName: '丙午',
      month: 10,
      monthName: '十月',
      day: 22,
      dayName: '廿二',
      leap: false,
    })
  })

  it('标记闰月', () => {
    expect(getLunarDateParts(new Date(2025, 6, 25))).toMatchObject({
      relatedYear: 2025,
      month: 6,
      day: 1,
      monthName: '闰六月',
      leap: true,
    })
  })
})

describe('农历日期多语格式化', () => {
  it('中文使用命名农历', () => {
    for (const locale of ['zh-CN', 'zh-TW'] as const) {
      const text = format(locale)
      expect(text, locale).toContain('丙午')
      expect(text, locale).toContain('十月')
      expect(text, locale).toContain('廿二')
    }
  })

  it('英日使用数字农历，不泄漏中文月日名称', () => {
    for (const locale of ['en-US', 'ja-JP'] as const) {
      const text = format(locale)
      expect(text, locale).toContain('2026')
      expect(text, locale).not.toContain('丙午')
      expect(text, locale).not.toContain('十月')
      expect(text, locale).not.toContain('廿二')
    }
  })
})
