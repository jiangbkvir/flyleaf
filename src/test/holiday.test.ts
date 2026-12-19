import { beforeEach, describe, expect, it } from 'vitest'
import {
  HOLIDAY_CACHE_KEY,
  aggregateHolidayPeriods,
  fetchHolidayYear,
  fetchHolidayYears,
  formatHolidayRange,
  holidayNameKey,
  holidayYears,
  mergeHolidayYears,
  normalizeHolidayYear,
  readHolidayCache,
  upcomingHolidays,
  writeHolidayCache,
  type HolidayDay,
  type HolidayYearData,
} from '@/lib/model/widgets/holiday'
import { translateMessage, type MessageTree } from '@/lib/i18n'
import type { SupportedLocale } from '@/types'
import countdownEnUS from '@/widgets/components/countdown/i18n/en-US'
import countdownJaJP from '@/widgets/components/countdown/i18n/ja-JP'
import countdownZhCN from '@/widgets/components/countdown/i18n/zh-CN'
import countdownZhTW from '@/widgets/components/countdown/i18n/zh-TW'

const y2026: HolidayYearData = {
  year: 2026,
  days: [
    { name: '元旦', date: '2026-01-01', isOffDay: true },
    { name: '元旦', date: '2026-01-02', isOffDay: true },
    { name: '元旦', date: '2026-01-03', isOffDay: false },
    { name: '春节', date: '2026-02-15', isOffDay: true },
    { name: '春节', date: '2026-02-16', isOffDay: true },
    { name: '清明节', date: '2026-04-04', isOffDay: true },
    { name: '劳动节', date: '2026-05-01', isOffDay: true },
    { name: '国庆节', date: '2026-10-01', isOffDay: true },
  ],
}

const y2027: HolidayYearData = {
  year: 2027,
  days: [
    { name: '元旦', date: '2027-01-01', isOffDay: true },
    { name: '元旦', date: '2027-01-02', isOffDay: true },
    { name: '元旦', date: '2027-01-03', isOffDay: true },
    { name: '春节', date: '2027-02-05', isOffDay: true },
    { name: '清明节', date: '2027-04-03', isOffDay: true },
  ],
}

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as Response
}

function errorResponse(): Response {
  return {
    ok: false,
    status: 500,
    json: async () => null,
  } as Response
}

describe('节假日数据归一化', () => {
  const knownHolidayNames = [
    '元旦',
    '春节',
    '清明节',
    '劳动节',
    '端午节',
    '中秋节',
    '国庆节',
  ]

  it('已知节日名称映射为稳定翻译键，未知名称保留', () => {
    expect(knownHolidayNames.map(holidayNameKey)).toEqual([
      'newYearsDay',
      'springFestival',
      'qingming',
      'laborDay',
      'dragonBoat',
      'midAutumn',
      'nationalDay',
    ])
    expect(holidayNameKey('教师节')).toBeNull()
  })

  it('倒数日组件的四语包覆盖全部已知节日名称', () => {
    const packs: Record<SupportedLocale, MessageTree> = {
      'zh-CN': countdownZhCN,
      'zh-TW': countdownZhTW,
      'en-US': countdownEnUS,
      'ja-JP': countdownJaJP,
    }
    for (const [locale, pack] of Object.entries(packs) as [
      SupportedLocale,
      MessageTree,
    ][]) {
      for (const name of knownHolidayNames) {
        const key = holidayNameKey(name)
        expect(key, name).toBeTruthy()
        if (!key) continue
        const message = translateMessage(
          pack,
          `widgets.holiday.names.${key}`,
          locale,
        )
        expect(message, `${locale} ${name}`).not.toBe(
          `widgets.holiday.names.${key}`,
        )
      }
    }
  })

  it('过滤非法日期、空名称和非布尔休息标记', () => {
    const normalized = normalizeHolidayYear({
      year: 2026,
      days: [
        { name: ' 元旦 ', date: '2026-01-01', isOffDay: true },
        { name: '', date: '2026-01-02', isOffDay: true },
        { name: '坏日期', date: '2026-02-30', isOffDay: true },
        { name: '坏标记', date: '2026-03-01', isOffDay: 'yes' },
        { name: '缺日期', isOffDay: true },
        null,
      ],
    })

    expect(normalized).toEqual({
      year: 2026,
      days: [{ name: '元旦', date: '2026-01-01', isOffDay: true }],
    })
  })

  it('缺少年份时按首条日期推断，空数据返回 null', () => {
    expect(normalizeHolidayYear({ days: y2026.days })?.year).toBe(2026)
    expect(normalizeHolidayYear({ year: 2026, days: [] })).toBeNull()
    expect(normalizeHolidayYear(null)).toBeNull()
  })

  it('同一天同一名称只保留一次', () => {
    const normalized = normalizeHolidayYear({
      year: 2026,
      days: [y2026.days[0], y2026.days[0]],
    })
    expect(normalized?.days).toHaveLength(1)
  })
})

describe('假期区间聚合', () => {
  it('只保留休息日，并把同一节日连续日期合并', () => {
    const periods = aggregateHolidayPeriods(y2026.days)
    expect(periods.map((period) => [period.name, period.startDate, period.endDate, period.days])).toEqual([
      ['元旦', '2026-01-01', '2026-01-02', 2],
      ['春节', '2026-02-15', '2026-02-16', 2],
      ['清明节', '2026-04-04', '2026-04-04', 1],
      ['劳动节', '2026-05-01', '2026-05-01', 1],
      ['国庆节', '2026-10-01', '2026-10-01', 1],
    ])
  })

  it('相邻但名称不同、或同名但不连续时不合并', () => {
    const days: HolidayDay[] = [
      { name: '中秋节', date: '2026-09-25', isOffDay: true },
      { name: '国庆节', date: '2026-09-26', isOffDay: true },
      { name: '国庆节', date: '2026-09-28', isOffDay: true },
    ]
    const periods = aggregateHolidayPeriods(days)
    expect(periods.map((period) => `${period.name}:${period.days}`)).toEqual([
      '中秋节:1',
      '国庆节:1',
      '国庆节:1',
    ])
  })

  it('跨年同节日连续日期合并为同一区间', () => {
    const periods = mergeHolidayYears([
      {
        year: 2026,
        days: [{ name: '元旦', date: '2026-12-31', isOffDay: true }],
      },
      {
        year: 2027,
        days: [
          { name: '元旦', date: '2027-01-01', isOffDay: true },
          { name: '元旦', date: '2027-01-02', isOffDay: true },
        ],
      },
    ])

    expect(periods).toEqual([
      {
        name: '元旦',
        startDate: '2026-12-31',
        endDate: '2027-01-02',
        days: 3,
        year: 2026,
      },
    ])
  })

  it('合并多年时按日期和名称去重', () => {
    const periods = mergeHolidayYears([
      y2026,
      { year: 2026, days: [y2026.days[0]] },
      y2027,
    ])
    expect(periods.filter((period) => period.name === '元旦')).toEqual([
      {
        name: '元旦',
        startDate: '2026-01-01',
        endDate: '2026-01-02',
        days: 2,
        year: 2026,
      },
      {
        name: '元旦',
        startDate: '2027-01-01',
        endDate: '2027-01-03',
        days: 3,
        year: 2027,
      },
    ])
  })
})

describe('节假日倒计时', () => {
  const periods = mergeHolidayYears([y2026, y2027])

  it('当前年份和下一年度一起获取', () => {
    expect(holidayYears(new Date(2026, 11, 2))).toEqual([2026, 2027])
  })

  it('过滤已结束假期并计算未来假期天数', () => {
    const upcoming = upcomingHolidays(periods, new Date(2026, 11, 2), 10)
    expect(upcoming[0]).toMatchObject({
      name: '元旦',
      startDate: '2027-01-01',
      status: 'upcoming',
      daysUntilStart: 30,
      daysRemaining: 3,
    })
    expect(upcoming.some((holiday) => holiday.name === '国庆节')).toBe(false)
  })

  it('明天开始时天数正确', () => {
    const upcoming = upcomingHolidays(periods, new Date(2026, 11, 31), 10)
    expect(upcoming[0]).toMatchObject({
      name: '元旦',
      daysUntilStart: 1,
      status: 'upcoming',
    })
  })

  it('假期进行中显示剩余天数，最后一天为 1', () => {
    const middle = upcomingHolidays(periods, new Date(2027, 0, 2), 10)[0]
    expect(middle).toMatchObject({
      name: '元旦',
      status: 'ongoing',
      daysUntilStart: 0,
      daysRemaining: 2,
    })

    const lastDay = upcomingHolidays(periods, new Date(2027, 0, 3), 10)[0]
    expect(lastDay).toMatchObject({
      name: '元旦',
      status: 'ongoing',
      daysRemaining: 1,
    })
  })

  it('格式化同年与跨年日期范围', () => {
    expect(
      formatHolidayRange({ startDate: '2027-01-01', endDate: '2027-01-03' }),
    ).toBe('2027年1月1日–1月3日')
    expect(
      formatHolidayRange({ startDate: '2026-12-31', endDate: '2027-01-02' }),
    ).toBe('2026年12月31日–2027年1月2日')
    expect(
      formatHolidayRange({ startDate: '2027-06-09', endDate: '2027-06-09' }),
    ).toBe('2027年6月9日')
  })
})

describe('节假日接口', () => {
  it('主 CDN 失败后回退 raw.githubusercontent.com', async () => {
    const calls: string[] = []
    const fetchImpl = (async (input: RequestInfo | URL) => {
      calls.push(String(input))
      return calls.length === 1 ? errorResponse() : jsonResponse(y2026)
    }) as typeof fetch

    const data = await fetchHolidayYear(2026, fetchImpl, 1_000)
    expect(data.year).toBe(2026)
    expect(calls[0]).toContain('cdn.jsdelivr.net')
    expect(calls[1]).toContain('raw.githubusercontent.com')
  })

  it('前两个来源失败后解析 GitHub API 的 base64 内容', async () => {
    const calls: string[] = []
    const fetchImpl = (async (input: RequestInfo | URL) => {
      calls.push(String(input))
      if (calls.length < 3) return errorResponse()
      const bytes = new TextEncoder().encode(JSON.stringify(y2026))
      const content = btoa(String.fromCharCode(...bytes))
      return jsonResponse({ content, encoding: 'base64' })
    }) as typeof fetch

    const data = await fetchHolidayYear(2026, fetchImpl, 1_000)
    expect(data.year).toBe(2026)
    expect(calls[2]).toContain('api.github.com')
  })

  it('下一年度获取失败时保留当前年度数据', async () => {
    const fetchImpl = (async (input: RequestInfo | URL) => {
      return String(input).includes('/2027.json')
        ? errorResponse()
        : jsonResponse(y2026)
    }) as typeof fetch

    const result = await fetchHolidayYears([2026, 2027], fetchImpl, 1_000)
    expect(result.years.map((year) => year.year)).toEqual([2026])
    expect(result.failedYears).toEqual([2027])
  })

  it('所有年度都失败时抛出错误', async () => {
    const fetchImpl = (async () => errorResponse()) as typeof fetch
    await expect(fetchHolidayYears([2026, 2027], fetchImpl, 1_000)).rejects.toThrow(
      '节假日数据获取失败',
    )
  })
})

describe('节假日缓存', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('写入后可读取，超过 TTL 后失效', () => {
    writeHolidayCache([y2026], 1_000)
    expect(readHolidayCache({ now: 2_000, maxAgeMs: 1_500 }).map((year) => year.year)).toEqual([
      2026,
    ])
    expect(readHolidayCache({ now: 3_000, maxAgeMs: 1_500 })).toEqual([])
  })

  it('忽略损坏或结构不完整的缓存', () => {
    window.localStorage.setItem(HOLIDAY_CACHE_KEY, '{bad json')
    expect(readHolidayCache()).toEqual([])

    window.localStorage.setItem(
      HOLIDAY_CACHE_KEY,
      JSON.stringify({ savedAt: 1_000, years: [{ days: [] }] }),
    )
    expect(readHolidayCache({ now: 1_000 })).toEqual([])
  })
})
