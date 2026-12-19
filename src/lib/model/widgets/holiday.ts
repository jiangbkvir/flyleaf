import { translateCurrent } from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'
import type { SupportedLocale } from '@/types'

const DAY_MS = 86_400_000
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const FETCH_TIMEOUT_MS = 7_000

export const HOLIDAY_CACHE_KEY = 'flyleaf.v1.holidays'
export const HOLIDAY_CACHE_TTL = 12 * 60 * 60 * 1_000

export interface HolidayDay {
  name: string
  date: string
  isOffDay: boolean
}

export interface HolidayYearData {
  year: number
  days: HolidayDay[]
}

export interface HolidayPeriod {
  name: string
  startDate: string
  endDate: string
  days: number
  year: number
}

export interface HolidayOccurrence extends HolidayPeriod {
  status: 'upcoming' | 'ongoing'
  daysUntilStart: number
  daysRemaining: number
}

const HOLIDAY_NAME_KEYS: Record<string, string> = {
  元旦: 'newYearsDay',
  春节: 'springFestival',
  清明节: 'qingming',
  劳动节: 'laborDay',
  端午节: 'dragonBoat',
  中秋节: 'midAutumn',
  国庆节: 'nationalDay',
}

export function holidayNameKey(name: string): string | null {
  return HOLIDAY_NAME_KEYS[name.trim()] ?? null
}

type HolidayTranslate = (
  key:
    | 'widgets.holiday.apiError'
    | 'widgets.holiday.fetchYearError'
    | 'widgets.holiday.fetchFailed',
  params?: Record<string, string | number | undefined>,
) => string

interface DateParts {
  year: number
  month: number
  day: number
}

function parseISODate(value: string): DateParts | null {
  const match = DATE_RE.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

function isoFromParts({ year, month, day }: DateParts) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function timestamp(parts: DateParts) {
  return Date.UTC(parts.year, parts.month - 1, parts.day)
}

export function holidayToday(now = new Date()): string {
  return isoFromParts({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  })
}

export function holidayYears(now = new Date()): number[] {
  const year = now.getFullYear()
  return [year, year + 1]
}

export function daysBetweenISO(from: string, to: string): number {
  const start = parseISODate(from)
  const end = parseISODate(to)
  if (!start || !end) return 0
  return Math.round((timestamp(end) - timestamp(start)) / DAY_MS)
}

export function normalizeHolidayYear(input: unknown): HolidayYearData | null {
  if (!input || typeof input !== 'object') return null
  const record = input as Record<string, unknown>
  const rawDays = Array.isArray(record.days) ? record.days : []
  const seen = new Set<string>()
  const days: HolidayDay[] = []

  for (const raw of rawDays) {
    if (!raw || typeof raw !== 'object') continue
    const day = raw as Record<string, unknown>
    if (typeof day.name !== 'string' || typeof day.date !== 'string') continue
    if (typeof day.isOffDay !== 'boolean' || !parseISODate(day.date)) continue
    const name = day.name.trim()
    if (!name) continue
    const key = `${day.date}|${name}`
    if (seen.has(key)) continue
    seen.add(key)
    days.push({ name, date: day.date, isOffDay: day.isOffDay })
  }

  if (days.length === 0) return null
  days.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
  const declaredYear =
    typeof record.year === 'number' && Number.isInteger(record.year)
      ? record.year
      : Number(days[0].date.slice(0, 4))
  return { year: declaredYear, days }
}

export function aggregateHolidayPeriods(days: HolidayDay[]): HolidayPeriod[] {
  const sorted = days
    .filter((day) => day.isOffDay && Boolean(parseISODate(day.date)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
  const periods: HolidayPeriod[] = []

  for (const day of sorted) {
    const previous = periods[periods.length - 1]
    if (
      previous &&
      previous.name === day.name &&
      daysBetweenISO(previous.endDate, day.date) === 1
    ) {
      previous.endDate = day.date
      previous.days += 1
      continue
    }
    const year = Number(day.date.slice(0, 4))
    periods.push({
      name: day.name,
      startDate: day.date,
      endDate: day.date,
      days: 1,
      year,
    })
  }

  return periods
}

export function mergeHolidayYears(years: HolidayYearData[]): HolidayPeriod[] {
  const seen = new Set<string>()
  const days: HolidayDay[] = []
  for (const year of years) {
    for (const day of year.days) {
      const key = `${day.date}|${day.name}|${day.isOffDay ? 'off' : 'work'}`
      if (seen.has(key)) continue
      seen.add(key)
      days.push(day)
    }
  }
  return aggregateHolidayPeriods(days)
}

export function upcomingHolidays(
  periods: HolidayPeriod[],
  now = new Date(),
  limit = 6,
): HolidayOccurrence[] {
  const today = holidayToday(now)
  return periods
    .filter((period) => period.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name))
    .slice(0, Math.max(0, limit))
    .map((period) => {
      const ongoing = period.startDate <= today
      const daysUntilStart = ongoing ? 0 : daysBetweenISO(today, period.startDate)
      const daysRemaining = ongoing
        ? Math.max(0, daysBetweenISO(today, period.endDate) + 1)
        : period.days
      return {
        ...period,
        status: ongoing ? 'ongoing' : 'upcoming',
        daysUntilStart,
        daysRemaining,
      }
    })
}

function formatDatePart(parts: DateParts, includeYear: boolean) {
  return `${includeYear ? `${parts.year}年` : ''}${parts.month}月${parts.day}日`
}

function dateFromParts(parts: DateParts) {
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
}

export function formatHolidayRange(
  period: Pick<HolidayPeriod, 'startDate' | 'endDate'>,
  locale: SupportedLocale = 'zh-CN',
) {
  const start = parseISODate(period.startDate)
  const end = parseISODate(period.endDate)
  if (!start || !end) return period.startDate
  if (locale === 'zh-TW') {
    const fullFormat = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      timeZone: 'UTC',
    })
    const shortFormat = new Intl.DateTimeFormat(locale, {
      month: 'numeric',
      day: 'numeric',
      timeZone: 'UTC',
    })
    const startText = fullFormat.format(dateFromParts(start))
    if (start.year === end.year && start.month === end.month && start.day === end.day) {
      return startText
    }
    const endText =
      start.year === end.year
        ? shortFormat.format(dateFromParts(end))
        : fullFormat.format(dateFromParts(end))
    return `${startText}–${endText}`
  }
  if (locale !== 'zh-CN') {
    const dayFormat = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })
    if (start.year === end.year && start.month === end.month && start.day === end.day) {
      return dayFormat.format(dateFromParts(start))
    }
    if (start.year === end.year) {
      const endFormat = new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      })
      return `${dayFormat.format(dateFromParts(start))} – ${endFormat.format(
        dateFromParts(end),
      )}`
    }
    return `${dayFormat.format(dateFromParts(start))} – ${dayFormat.format(
      dateFromParts(end),
    )}`
  }
  if (start.year === end.year && start.month === end.month && start.day === end.day) {
    return formatDatePart(start, true)
  }
  return `${formatDatePart(start, true)}–${formatDatePart(end, start.year !== end.year)}`
}

interface HolidayCache {
  savedAt: number
  years: HolidayYearData[]
}

export function readHolidayCache({
  now = Date.now(),
  maxAgeMs = HOLIDAY_CACHE_TTL,
}: {
  now?: number
  maxAgeMs?: number
} = {}): HolidayYearData[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(HOLIDAY_CACHE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Partial<HolidayCache> | null
    if (!parsed || typeof parsed !== 'object') return []
    if (typeof parsed.savedAt !== 'number' || !Number.isFinite(parsed.savedAt)) return []
    if (now - parsed.savedAt > maxAgeMs) return []
    if (!Array.isArray(parsed.years)) return []
    return parsed.years.flatMap((year) => {
      const normalized = normalizeHolidayYear(year)
      return normalized ? [normalized] : []
    })
  } catch {
    return []
  }
}

export function writeHolidayCache(years: HolidayYearData[], now = Date.now()) {
  if (typeof window === 'undefined') return
  try {
    const payload: HolidayCache = { savedAt: now, years }
    window.localStorage.setItem(HOLIDAY_CACHE_KEY, JSON.stringify(payload))
  } catch {
    // 缓存不可用时忽略
  }
}

const HOLIDAY_SOURCES: Array<(year: number) => string> = [
  (year) => `https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/${year}.json`,
  (year) =>
    `https://raw.githubusercontent.com/NateScarlet/holiday-cn/master/${year}.json`,
  (year) =>
    `https://api.github.com/repos/NateScarlet/holiday-cn/contents/${year}.json`,
]

function decodeBase64Utf8(value: string) {
  const binary = atob(value.replace(/\s+/g, ''))
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function unwrapHolidayPayload(input: unknown): unknown {
  if (!input || typeof input !== 'object') return input
  const record = input as Record<string, unknown>
  if (Array.isArray(record.days)) return input
  if (typeof record.content !== 'string') return input
  try {
    return JSON.parse(decodeBase64Utf8(record.content))
  } catch {
    return input
  }
}

async function requestJson(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  translate?: HolidayTranslate,
): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) {
      throw new LocalizedError(
        translate?.('widgets.holiday.apiError', { status: response.status }) ??
          translateCurrent('widgets.holiday.apiError', {
            status: response.status,
          }),
      )
    }
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchHolidayYear(
  year: number,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = FETCH_TIMEOUT_MS,
  translate?: HolidayTranslate,
): Promise<HolidayYearData> {
  let lastError: unknown
  for (const source of HOLIDAY_SOURCES) {
    try {
      const payload = await requestJson(source(year), fetchImpl, timeoutMs, translate)
      const normalized = normalizeHolidayYear(unwrapHolidayPayload(payload))
      if (normalized) return normalized
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new LocalizedError(
        translate?.('widgets.holiday.fetchYearError', { year }) ??
          translateCurrent('widgets.holiday.fetchYearError', { year }),
      )
}

export async function fetchHolidayYears(
  years: number[],
  fetchImpl: typeof fetch = fetch,
  timeoutMs = FETCH_TIMEOUT_MS,
  translate?: HolidayTranslate,
): Promise<{ years: HolidayYearData[]; failedYears: number[] }> {
  const results = await Promise.all(
    years.map(async (year) => {
      try {
        return {
          year,
          data: await fetchHolidayYear(year, fetchImpl, timeoutMs, translate),
        }
      } catch {
        return { year, data: null }
      }
    }),
  )
  const loaded = results.flatMap((result) => (result.data ? [result.data] : []))
  if (loaded.length === 0) {
    throw new LocalizedError(
      translate?.('widgets.holiday.fetchFailed') ??
        translateCurrent('widgets.holiday.fetchFailed'),
    )
  }
  return {
    years: loaded,
    failedYears: results.filter((result) => !result.data).map((result) => result.year),
  }
}
