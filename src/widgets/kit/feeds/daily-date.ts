import type { MessageTranslator } from '@/lib/i18n'
import {
  formatLunarDate,
  getLunarDateParts,
} from '@/lib/model/widgets/lunar'
import type { SupportedLocale } from '@/types'

interface DailyDateSource {
  date: string
  day_of_week: string
  lunar_date: string
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function parseISODate(value: string): Date | null {
  const match = ISO_DATE_RE.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day, 12)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

export function formatDailyDate(
  daily: DailyDateSource,
  locale: SupportedLocale,
  translate: MessageTranslator,
): string {
  const date = parseISODate(daily.date)
  const segments: string[] = []

  if (date) {
    segments.push(
      new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(date),
    )
    segments.push(
      new Intl.DateTimeFormat(locale, {
        weekday: 'long',
      }).format(date),
    )
  } else {
    if (daily.date) segments.push(daily.date)
    if (locale === 'zh-CN' && daily.day_of_week) {
      segments.push(daily.day_of_week)
    }
  }

  const lunarParts = date ? getLunarDateParts(date) : null
  if (lunarParts) {
    segments.push(
      formatLunarDate(lunarParts, locale, translate, {
        named: 'widgets.feeds.lunarDateNamed',
        numeric: 'widgets.feeds.lunarDateNumeric',
      }),
    )
  } else if (locale === 'zh-CN' && daily.lunar_date) {
    segments.push(daily.lunar_date)
  }

  return segments.join(' · ')
}
