import type { MessageTranslator } from '@/lib/i18n'
import type { SupportedLocale } from '@/types'

export const LUNAR_MONTH_NAMES = [
  '正月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '冬月',
  '腊月',
]

export const LUNAR_DAY_NAMES = [
  '初一',
  '初二',
  '初三',
  '初四',
  '初五',
  '初六',
  '初七',
  '初八',
  '初九',
  '初十',
  '十一',
  '十二',
  '十三',
  '十四',
  '十五',
  '十六',
  '十七',
  '十八',
  '十九',
  '二十',
  '廿一',
  '廿二',
  '廿三',
  '廿四',
  '廿五',
  '廿六',
  '廿七',
  '廿八',
  '廿九',
  '三十',
]

const MONTH_LOOKUP = new Map<string, number>([
  ...LUNAR_MONTH_NAMES.map((name, index) => [name, index + 1] as const),
  ['十一月', 11],
  ['十二月', 12],
])

export interface LunarDateParts {
  relatedYear: number
  month: number
  day: number
  leap: boolean
  monthName: string
  dayName: string
  yearName?: string
}

let formatter: Intl.DateTimeFormat | null = null

function getFormatter() {
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
  return formatter
}

export function lunarMonthLabel(month: number) {
  return LUNAR_MONTH_NAMES[month - 1] ?? ''
}

export function lunarDayLabel(day: number) {
  return LUNAR_DAY_NAMES[day - 1] ?? ''
}

export function getLunarDateParts(date: Date): LunarDateParts | null {
  try {
    const parts = getFormatter().formatToParts(date)
    const findPart = (type: string) =>
      parts.find((part) => (part.type as string) === type)?.value
    const yearName = findPart('yearName')
    const relatedYear = Number(
      findPart('relatedYear') ?? findPart('year') ?? date.getFullYear(),
    )
    const rawMonth = findPart('month')
    const rawDay = findPart('day')
    if (
      !rawMonth ||
      !rawDay ||
      !Number.isInteger(relatedYear) ||
      relatedYear <= 0
    ) {
      return null
    }
    const leap = rawMonth.startsWith('闰')
    const monthName = leap ? rawMonth.slice(1) : rawMonth
    const month = MONTH_LOOKUP.get(monthName)
    const dayNumber = Number(rawDay)
    if (!month || !Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 30) {
      return null
    }
    const day =
      dayNumber <= LUNAR_DAY_NAMES.length
        ? LUNAR_DAY_NAMES[dayNumber - 1]
        : rawDay
    return {
      relatedYear,
      month,
      day: dayNumber,
      leap,
      monthName: rawMonth,
      dayName: day,
      yearName,
    }
  } catch {
    return null
  }
}

export function lunarDateText(date: Date): string {
  const parts = getLunarDateParts(date)
  if (!parts) return ''
  return `${parts.yearName ? `${parts.yearName}年 ` : ''}${parts.monthName}${parts.dayName}`
}

export function formatLunarDate(
  parts: LunarDateParts,
  locale: SupportedLocale,
  translate: MessageTranslator,
  keys: { named: string; numeric: string },
): string {
  const useNamed =
    (locale === 'zh-CN' || locale === 'zh-TW') && Boolean(parts.yearName)
  return translate(useNamed ? keys.named : keys.numeric, {
    year: parts.relatedYear,
    yearName: parts.yearName ?? '',
    month: parts.month,
    monthName: parts.monthName,
    day: parts.day,
    dayName: parts.dayName,
  })
}

export function nextLunarOccurrence(
  month: number,
  day: number,
  from = new Date(),
  maxDays = 800,
): Date | null {
  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(day) ||
    day < 1 ||
    day > 30
  ) {
    return null
  }
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12)
  for (let offset = 0; offset <= maxDays; offset += 1) {
    const candidate = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + offset,
      12,
    )
    const parts = getLunarDateParts(candidate)
    if (parts && !parts.leap && parts.month === month && parts.day === day) {
      return candidate
    }
  }
  return null
}
