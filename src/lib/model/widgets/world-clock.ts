export interface WorldClockCity {
  id: string
  name: string
  country: string
  timeZone: string
}

export interface ZonedTimeParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

export interface FormatTimeOptions {
  hour12?: boolean
  showSeconds?: boolean
}

export const WORLD_CLOCK_CITIES: WorldClockCity[] = [
  { id: 'beijing', name: '北京', country: '中国', timeZone: 'Asia/Shanghai' },
  { id: 'tokyo', name: '东京', country: '日本', timeZone: 'Asia/Tokyo' },
  { id: 'london', name: '伦敦', country: '英国', timeZone: 'Europe/London' },
  { id: 'new-york', name: '纽约', country: '美国', timeZone: 'America/New_York' },
  { id: 'los-angeles', name: '洛杉矶', country: '美国', timeZone: 'America/Los_Angeles' },
  { id: 'sydney', name: '悉尼', country: '澳大利亚', timeZone: 'Australia/Sydney' },
  { id: 'paris', name: '巴黎', country: '法国', timeZone: 'Europe/Paris' },
  { id: 'dubai', name: '迪拜', country: '阿联酋', timeZone: 'Asia/Dubai' },
]

const formatterCache = new Map<string, Intl.DateTimeFormat | null>()

function getFormatter(timeZone: string) {
  if (formatterCache.has(timeZone)) return formatterCache.get(timeZone) ?? null
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    formatterCache.set(timeZone, formatter)
    return formatter
  } catch {
    formatterCache.set(timeZone, null)
    return null
  }
}

function partValue(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) {
  return Number(parts.find((part) => part.type === type)?.value ?? NaN)
}

export function getZonedTimeParts(date: Date, timeZone: string): ZonedTimeParts | null {
  const formatter = getFormatter(timeZone)
  if (!formatter) return null
  const parts = formatter.formatToParts(date)
  const value: ZonedTimeParts = {
    year: partValue(parts, 'year'),
    month: partValue(parts, 'month'),
    day: partValue(parts, 'day'),
    hour: partValue(parts, 'hour'),
    minute: partValue(parts, 'minute'),
    second: partValue(parts, 'second'),
  }
  return Object.values(value).every(Number.isFinite) ? value : null
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function formatTimeParts(
  parts: ZonedTimeParts,
  { hour12 = false, showSeconds = true }: FormatTimeOptions = {},
  locale = 'zh-CN',
) {
  const minute = `${pad(parts.minute)}${showSeconds ? `:${pad(parts.second)}` : ''}`
  if (!hour12) {
    return { time: `${pad(parts.hour)}:${minute}`, period: '' }
  }
  return {
    time: `${parts.hour % 12 || 12}:${minute}`,
    period: new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true }).formatToParts(new Date(2000, 0, 1, parts.hour)).find((part) => part.type === 'dayPeriod')?.value ?? (parts.hour < 12 ? '上午' : '下午'),
  }
}

export function formatClockTime(
  date: Date,
  timeZone: string,
  options: FormatTimeOptions = {},
  locale = 'zh-CN',
) {
  const parts = getZonedTimeParts(date, timeZone)
  if (!parts) return '--:--'
  const { time, period } = formatTimeParts(parts, options, locale)
  return period ? `${period} ${time}` : time
}

export function getTimeZoneOffsetMinutes(date: Date, timeZone: string) {
  const parts = getZonedTimeParts(date, timeZone)
  if (!parts) return null
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  )
  const base = Math.floor(date.getTime() / 1000) * 1000
  return Math.round((asUtc - base) / 60_000)
}

export function formatOffsetFromLocal(
  date: Date,
  timeZone: string,
  localOffsetMinutes = -date.getTimezoneOffset(),
  locale = 'zh-CN',
) {
  const offset = getTimeZoneOffsetMinutes(date, timeZone)
  if (offset === null) return '—'
  const diff = offset - localOffsetMinutes
  if (diff === 0) return locale === 'ja-JP' ? '現地' : locale === 'en-US' ? 'Local' : locale === 'zh-TW' ? '本地' : '本地'
  const abs = Math.abs(diff)
  const hours = (abs / 60).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
  return `${diff > 0 ? '+' : '-'}${hours}h`
}

export function getCalendarDayOffset(
  date: Date,
  timeZone: string,
  referenceTimeZone?: string,
) {
  const target = getZonedTimeParts(date, timeZone)
  if (!target) return null
  const reference = referenceTimeZone
    ? getZonedTimeParts(date, referenceTimeZone)
    : {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
      }
  if (!reference) return null
  const targetDay = Date.UTC(target.year, target.month - 1, target.day)
  const referenceDay = Date.UTC(reference.year, reference.month - 1, reference.day)
  return Math.round((targetDay - referenceDay) / 86_400_000)
}

export function formatDayOffset(offset: number | null, locale = 'zh-CN') {
  if (offset === null) return '—'
  if (locale === 'en-US') {
    if (offset === 0) return 'Today'
    if (offset === 1) return 'Tomorrow'
    if (offset === -1) return 'Yesterday'
    return `${offset > 0 ? '+' : ''}${offset} days`
  }
  if (locale === 'ja-JP') {
    if (offset === 0) return '今日'
    if (offset === 1) return '明日'
    if (offset === -1) return '昨日'
    return `${offset > 0 ? '+' : ''}${offset}日`
  }
  if (offset === 0) return '今天'
  if (offset === 1) return '明天'
  if (offset === -1) return '昨天'
  return offset > 0 ? `+${offset} 天` : `${offset} 天`
}
