import { sixtyEndpoint } from './sixty'

export const EPIC_GAMES_PATH = '/v2/epic'

export interface EpicGame {
  id: string
  title: string
  cover?: string
  description?: string
  seller?: string
  link?: string
  originalPrice?: number
  originalPriceDesc?: string
  isFreeNow: boolean
  freeStartAt?: number
  freeEndAt?: number
}

export function epicEndpoint(api: string | undefined): string {
  return sixtyEndpoint(api, EPIC_GAMES_PATH)
}

function normalizeHttpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const url = value.trim()
  return /^https?:\/\//i.test(url) ? url : undefined
}

function toFiniteNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

function parseDateText(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined
  const match = value
    .trim()
    .match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/)
  if (!match) return undefined
  const [, year, month, day, hour, minute, second] = match
  const timestamp = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour ?? 0),
    Number(minute ?? 0),
    Number(second ?? 0),
  ).getTime()
  return Number.isFinite(timestamp) ? timestamp : undefined
}

function extractList(input: unknown): unknown[] {
  if (Array.isArray(input)) return input
  if (!input || typeof input !== 'object') return []
  const record = input as Record<string, unknown>
  for (const key of ['items', 'list', 'games', 'data']) {
    if (Array.isArray(record[key])) return record[key]
  }
  return []
}

export function normalizeEpicGames(input: unknown): EpicGame[] {
  return extractList(input).flatMap((item, index) => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    const title = typeof record.title === 'string' ? record.title.trim() : ''
    if (!title) return []

    const id =
      typeof record.id === 'string' || typeof record.id === 'number'
        ? String(record.id)
        : `${index}-${title}`
    const price = toFiniteNumber(record.original_price)
    const freeEndAt =
      toFiniteNumber(record.free_end_at) ?? parseDateText(record.free_end)
    const freeStartAt =
      toFiniteNumber(record.free_start_at) ?? parseDateText(record.free_start)

    return [
      {
        id,
        title,
        cover: normalizeHttpUrl(record.cover),
        description:
          typeof record.description === 'string' && record.description.trim()
            ? record.description.trim()
            : undefined,
        seller:
          typeof record.seller === 'string' && record.seller.trim()
            ? record.seller.trim()
            : undefined,
        link: normalizeHttpUrl(record.link),
        originalPrice: price && price > 0 ? price : undefined,
        originalPriceDesc:
          typeof record.original_price_desc === 'string' &&
          record.original_price_desc.trim() &&
          record.original_price_desc.trim() !== '0'
            ? record.original_price_desc.trim()
            : price && price > 0
              ? `¥${price.toFixed(2)}`
              : undefined,
        isFreeNow: record.is_free_now === true,
        freeStartAt,
        freeEndAt,
      },
    ]
  })
}

export function formatEpicDate(timestamp?: number, locale = 'zh-CN'): string {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric' }).format(date)
}

export function epicDeadlineLabel(
  game: EpicGame,
  locale = 'zh-CN',
  translate: (key: 'limited' | 'upcoming' | 'until' | 'from', params?: { date: string }) => string = (key, params) => {
    if (key === 'limited') return '限时免费'
    if (key === 'upcoming') return '即将免费'
    if (key === 'until') return `免费至 ${params?.date ?? ''}`
    return `${params?.date ?? ''} 起免费`
  },
): string {
  const date = formatEpicDate(game.freeEndAt, locale)
  if (!date) return translate(game.isFreeNow ? 'limited' : 'upcoming')
  return game.isFreeNow
    ? translate('until', { date })
    : translate('from', { date: formatEpicDate(game.freeStartAt, locale) || date })
}
