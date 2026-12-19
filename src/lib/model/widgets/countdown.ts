import { nextLunarOccurrence } from './lunar'
import { translateCurrentWidgetMessage } from '@/lib/i18n/current'
import { createId } from '@/lib/utils'

export type CountdownCalendar = 'solar' | 'lunar'

export interface CountdownItem {
  id: string
  title: string
  date: string
  calendar?: CountdownCalendar
  lunarMonth?: number
  lunarDay?: number
}

export interface CountdownInput {
  title: string
  date?: string
  calendar?: CountdownCalendar
  lunarMonth?: number
  lunarDay?: number
}

export const COUNTDOWN_ITEMS_KEY = 'flyleaf.v1.countdown'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const lunarOccurrenceCache = new Map<string, string | null>()

function isoFromDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayISO(now = new Date()): string {
  return isoFromDate(now)
}

export function isValidCountdownDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false
  return !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
}

function isValidLunarDate(month?: number, day?: number) {
  return (
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    (month as number) >= 1 &&
    (month as number) <= 12 &&
    (day as number) >= 1 &&
    (day as number) <= 30
  )
}

export function resolveCountdownDate(item: CountdownItem, now = new Date()): string {
  if (item.calendar !== 'lunar' || !isValidLunarDate(item.lunarMonth, item.lunarDay)) {
    return item.date
  }
  const month = item.lunarMonth as number
  const day = item.lunarDay as number
  const cacheKey = `${month}-${day}-${todayISO(now)}`
  const cached = lunarOccurrenceCache.get(cacheKey)
  if (cached !== undefined) return cached ?? item.date

  const next = nextLunarOccurrence(month, day, now)
  const value = next ? isoFromDate(next) : null
  if (lunarOccurrenceCache.size > 500) lunarOccurrenceCache.clear()
  lunarOccurrenceCache.set(cacheKey, value)
  return value ?? item.date
}

export function normalizeCountdownItems(raw: unknown): CountdownItem[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item): CountdownItem[] => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    if (typeof record.id !== 'string') return []

    const title = typeof record.title === 'string' ? record.title : ''
    if (record.calendar === 'lunar') {
      const lunarMonth = Number(record.lunarMonth)
      const lunarDay = Number(record.lunarDay)
      if (!isValidLunarDate(lunarMonth, lunarDay)) return []
      const fallbackDate =
        typeof record.date === 'string' && isValidCountdownDate(record.date)
          ? record.date
          : todayISO()
      const draft: CountdownItem = {
        id: record.id,
        title,
        date: fallbackDate,
        calendar: 'lunar',
        lunarMonth,
        lunarDay,
      }
      return [{ ...draft, date: resolveCountdownDate(draft) }]
    }

    if (typeof record.date !== 'string' || !isValidCountdownDate(record.date)) return []
    return [{ id: record.id, title, date: record.date }]
  })
}

export function readCountdownItems(): CountdownItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(COUNTDOWN_ITEMS_KEY)
    return raw ? normalizeCountdownItems(JSON.parse(raw)) : []
  } catch {
    return []
  }
}

export function writeCountdownItems(items: CountdownItem[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(COUNTDOWN_ITEMS_KEY, JSON.stringify(items))
  } catch {
    // 存储不可用时忽略
  }
}

export function addCountdownItem(
  items: CountdownItem[],
  input: CountdownInput,
  id = createId('count'),
  now = new Date(),
): CountdownItem[] {
  if (input.calendar === 'lunar') {
    if (!isValidLunarDate(input.lunarMonth, input.lunarDay)) return items
    const draft: CountdownItem = {
      id,
      title: input.title.trim(),
      date: todayISO(now),
      calendar: 'lunar',
      lunarMonth: input.lunarMonth,
      lunarDay: input.lunarDay,
    }
    return [...items, { ...draft, date: resolveCountdownDate(draft, now) }]
  }

  const date = input.date || todayISO(now)
  if (!isValidCountdownDate(date)) return items
  return [...items, { id, title: input.title.trim(), date }]
}

export function updateCountdownItem(
  items: CountdownItem[],
  id: string,
  input: CountdownInput,
  now = new Date(),
): CountdownItem[] {
  if (input.calendar === 'lunar') {
    if (!isValidLunarDate(input.lunarMonth, input.lunarDay)) return items
    return items.map((item) => {
      if (item.id !== id) return item
      const draft: CountdownItem = {
        id,
        title: input.title.trim(),
        date: item.date,
        calendar: 'lunar',
        lunarMonth: input.lunarMonth,
        lunarDay: input.lunarDay,
      }
      return { ...draft, date: resolveCountdownDate(draft, now) }
    })
  }

  const date = input.date
  if (!date || !isValidCountdownDate(date)) return items
  return items.map((item) =>
    item.id === id ? { id, title: input.title.trim(), date } : item,
  )
}

export function removeCountdownItem(items: CountdownItem[], id: string): CountdownItem[] {
  return items.filter((item) => item.id !== id)
}

export interface CountdownInfo {
  days: number
  text: string
  kind: 'future' | 'today' | 'past'
}

type CountdownTranslate = (
  key: 'countdown.daysAfter' | 'countdown.daysBefore' | 'countdown.today',
) => string

export function countdownInfo(
  target: string | CountdownItem,
  now = new Date(),
  translate?: CountdownTranslate,
): CountdownInfo {
  const text = (key: 'countdown.daysAfter' | 'countdown.daysBefore' | 'countdown.today') =>
    translate?.(key) ?? translateCurrentWidgetMessage('countdown', key)
  const date = typeof target === 'string' ? target : resolveCountdownDate(target, now)
  const end = new Date(`${date}T00:00:00`)
  if (Number.isNaN(end.getTime())) {
    return {
      days: 0,
      text: text('countdown.today'),
      kind: 'today',
    }
  }
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000)
  if (days > 0) {
    return {
      days,
      text: text('countdown.daysAfter'),
      kind: 'future',
    }
  }
  if (days === 0) {
    return {
      days: 0,
      text: text('countdown.today'),
      kind: 'today',
    }
  }
  return {
    days: Math.abs(days),
    text: text('countdown.daysBefore'),
    kind: 'past',
  }
}
