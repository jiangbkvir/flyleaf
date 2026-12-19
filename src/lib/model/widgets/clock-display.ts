import { z } from 'zod'
import type { SupportedLocale, ToolPageData, ToolsData } from '@/types'
import { cardTypeOf } from '@/lib/model/tools/layout'

export const CLOCK_DISPLAY_THEME_IDS = [
  'default',
  'digital-watch',
  'comic',
  'led',
  'flip',
  'analog',
  'standby',
] as const

export type ClockDisplayTheme = (typeof CLOCK_DISPLAY_THEME_IDS)[number]
export type ClockDisplayTone = 'dark' | 'light'

export const CLOCK_DISPLAY_THEMES: Array<{
  id: ClockDisplayTheme
  label: string
}> = [
  { id: 'default', label: '默认' },
  { id: 'digital-watch', label: '数字手表' },
  { id: 'comic', label: '漫画字体' },
  { id: 'led', label: 'LED 显示屏' },
  { id: 'flip', label: '翻页时钟' },
  { id: 'analog', label: '指针时钟' },
  { id: 'standby', label: '待机时钟' },
]

export type ClockDisplayData = {
  theme: ClockDisplayTheme
  showDate: boolean
  showSeconds: boolean
  hour12: boolean
  fullscreenTone: ClockDisplayTone
}

export const CLOCK_DISPLAY_DEFAULTS: ClockDisplayData = {
  theme: 'default',
  showDate: true,
  showSeconds: false,
  hour12: false,
  fullscreenTone: 'dark',
}

export const clockDisplayDataSchema = z.object({
  theme: z.enum(CLOCK_DISPLAY_THEME_IDS).optional(),
  showDate: z.boolean().optional(),
  showSeconds: z.boolean().optional(),
  hour12: z.boolean().optional(),
  fullscreenTone: z.enum(['dark', 'light']).optional(),
})

function clockInstanceIdsForPage(page: ToolPageData, cards: ToolsData['cards']) {
  const hidden = new Set(page.hidden)
  const visible: string[] = []
  const concealed: string[] = []

  for (const item of page.layout) {
    const children = item.children ?? [item.i]
    const orderedChildren = item.activeId
      ? [
          ...children.filter((child) => child === item.activeId),
          ...children.filter((child) => child !== item.activeId),
        ]
      : children
    for (const instanceId of orderedChildren) {
      if (
        cardTypeOf(instanceId) !== 'clock-display' &&
        cards[instanceId]?.type !== 'clock-display'
      ) {
        continue
      }
      if (hidden.has(item.i) || hidden.has(instanceId)) concealed.push(instanceId)
      else visible.push(instanceId)
    }
  }

  return [...visible, ...concealed]
}

export function findClockDisplayInstanceId(tools: ToolsData) {
  const activePage = tools.pages.find((page) => page.id === tools.activePageId)
  const orderedPages = activePage
    ? [activePage, ...tools.pages.filter((page) => page.id !== activePage.id)]
    : tools.pages

  for (const page of orderedPages) {
    const instanceIds = clockInstanceIdsForPage(page, tools.cards)
    const configuredId = instanceIds.find(
      (instanceId) => tools.cards[instanceId]?.type === 'clock-display',
    )
    if (configuredId) return configuredId
    const builtinId = instanceIds.find((instanceId) => instanceId === 'clock-display')
    if (builtinId) return builtinId
  }

  return Object.entries(tools.cards).find(
    ([, card]) => card.type === 'clock-display',
  )?.[0]
}

export function normalizeClockDisplayData(raw: unknown): ClockDisplayData {
  const record =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {}

  return {
    theme: isClockDisplayTheme(record.theme)
      ? record.theme
      : CLOCK_DISPLAY_DEFAULTS.theme,
    showDate:
      typeof record.showDate === 'boolean'
        ? record.showDate
        : CLOCK_DISPLAY_DEFAULTS.showDate,
    showSeconds:
      typeof record.showSeconds === 'boolean'
        ? record.showSeconds
        : CLOCK_DISPLAY_DEFAULTS.showSeconds,
    hour12:
      typeof record.hour12 === 'boolean'
        ? record.hour12
        : CLOCK_DISPLAY_DEFAULTS.hour12,
    fullscreenTone:
      record.fullscreenTone === 'light' || record.fullscreenTone === 'dark'
        ? record.fullscreenTone
        : CLOCK_DISPLAY_DEFAULTS.fullscreenTone,
  }
}

export function resolveClockDisplayData(tools: ToolsData) {
  const instanceId = findClockDisplayInstanceId(tools)
  const card = instanceId ? tools.cards[instanceId] : undefined
  return normalizeClockDisplayData(
    card?.type === 'clock-display' ? card.data : undefined,
  )
}

export interface ClockDisplayTime {
  hourText: string
  minuteText: string
  secondText: string
  period: string
  text: string
}

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

const WEEKDAYS_SHORT = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const WEEKDAY_KEYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const

export type ClockDisplayTranslateKey =
  | 'period.am'
  | 'period.pm'
  | 'date.full'
  | 'date.compact'
  | `weekdays.long.${(typeof WEEKDAY_KEYS)[number]}`
  | `weekdays.short.${(typeof WEEKDAY_KEYS)[number]}`

export type ClockDisplayTranslate = (
  key: ClockDisplayTranslateKey,
  params?: Record<string, string | number | undefined>,
) => string

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function formatClockDisplayPeriod(
  date: Date,
  locale: SupportedLocale = 'zh-CN',
  translate?: ClockDisplayTranslate,
): string {
  const key = date.getHours() < 12 ? 'period.am' : 'period.pm'
  const translated = translate?.(key)
  if (translated && translated !== key) return translated
  try {
    const parts = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      hour12: true,
    }).formatToParts(date)
    const period = parts.find((part) => part.type === 'dayPeriod')?.value
    if (period) return period
  } catch {
    // 回退到简单判断
  }
  if (locale === 'zh-CN' || locale === 'zh-TW') {
    return date.getHours() < 12 ? '上午' : '下午'
  }
  if (locale === 'ja-JP') return date.getHours() < 12 ? '午前' : '午後'
  return date.getHours() < 12 ? 'AM' : 'PM'
}

export function isClockDisplayTheme(value: unknown): value is ClockDisplayTheme {
  return (
    typeof value === 'string' &&
    CLOCK_DISPLAY_THEME_IDS.includes(value as ClockDisplayTheme)
  )
}

export function formatClockDisplayTime(
  date: Date,
  hour12: boolean,
  locale: SupportedLocale = 'zh-CN',
  translate?: ClockDisplayTranslate,
): ClockDisplayTime {
  const hour24 = date.getHours()
  const hour = hour12 ? hour24 % 12 || 12 : hour24
  const hourText = pad(hour)
  const minuteText = pad(date.getMinutes())
  const secondText = pad(date.getSeconds())

  return {
    hourText,
    minuteText,
    secondText,
    period: hour12 ? formatClockDisplayPeriod(date, locale, translate) : '',
    text: `${hourText}:${minuteText}`,
  }
}

export function formatClockDisplayTimeLabel(
  time: ClockDisplayTime,
  showSeconds = false,
) {
  return `${time.period}${time.text}${showSeconds ? `:${time.secondText}` : ''}`
}

function formatZhClockDate(date: Date, compact: boolean) {
  if (compact) {
    return `${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS_SHORT[date.getDay()]}`
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS[date.getDay()]}`
}

export function formatClockDisplayDate(
  date: Date,
  compact = false,
  locale: SupportedLocale = 'zh-CN',
  translate?: ClockDisplayTranslate,
) {
  if (translate) {
    const weekdayKey = `weekdays.${compact ? 'short' : 'long'}.${
      WEEKDAY_KEYS[date.getDay()]
    }` as ClockDisplayTranslateKey
    const translatedWeekday = translate(weekdayKey)
    const dateText = new Intl.DateTimeFormat(locale, {
      ...(compact
        ? { month: 'long', day: 'numeric' }
        : { year: 'numeric', month: 'long', day: 'numeric' }),
    }).format(date)
    const weekday =
      translatedWeekday !== weekdayKey
        ? translatedWeekday
        : new Intl.DateTimeFormat(locale, {
            weekday: compact ? 'short' : 'long',
          }).format(date)
    const templateKey = compact ? 'date.compact' : 'date.full'
    const template = translate(templateKey, { date: dateText, weekday })
    if (template !== templateKey) return template
  }
  if (locale === 'zh-CN') return formatZhClockDate(date, compact)

  const dateText = new Intl.DateTimeFormat(locale, {
    ...(compact
      ? { month: 'long', day: 'numeric' }
      : { year: 'numeric', month: 'long', day: 'numeric' }),
  }).format(date)
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: compact ? 'short' : 'long',
  }).format(date)

  if (locale === 'zh-TW' || locale === 'ja-JP') {
    return `${dateText} ${weekday}`
  }
  return `${weekday}, ${dateText}`
}

export function splitClockDigits(value: string) {
  return value.split('')
}
