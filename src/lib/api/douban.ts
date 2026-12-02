import { sixtyEndpoint } from './sixty'

export const DOUBAN_TABS = [
  { id: 'movie', label: '电影', path: '/v2/douban/weekly/movie' },
  { id: 'tv-chinese', label: '国产剧', path: '/v2/douban/weekly/tv_chinese' },
  { id: 'tv-global', label: '海外剧', path: '/v2/douban/weekly/tv_global' },
  { id: 'show-chinese', label: '国内综艺', path: '/v2/douban/weekly/show_chinese' },
  { id: 'show-global', label: '海外综艺', path: '/v2/douban/weekly/show_global' },
] as const

export type DoubanTab = (typeof DOUBAN_TABS)[number]
export type DoubanTabId = DoubanTab['id']

export interface DoubanMovie {
  id: string
  rank: number
  title: string
  rating?: number
  ratingCount?: number
  subtitle?: string
  description?: string
  cover?: string
  coverFallback?: string
  url?: string
  tags: string[]
}

export function doubanEndpoint(api: string | undefined, tab: DoubanTab): string {
  return sixtyEndpoint(api, tab.path)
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

function extractList(input: unknown): unknown[] {
  if (Array.isArray(input)) return input
  if (!input || typeof input !== 'object') return []
  const record = input as Record<string, unknown>
  for (const key of ['items', 'list', 'subjects', 'data']) {
    if (Array.isArray(record[key])) return record[key]
  }
  return []
}

export function normalizeDoubanMovies(input: unknown): DoubanMovie[] {
  const movies: DoubanMovie[] = []

  extractList(input).forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const record = item as Record<string, unknown>
    const title = typeof record.title === 'string' ? record.title.trim() : ''
    if (!title) return

    const rating = toFiniteNumber(record.rating)
    const ratingCount = toFiniteNumber(record.rating_count)
    const rawTags = Array.isArray(record.tags) ? record.tags : []
    const id =
      typeof record.id === 'string' || typeof record.id === 'number'
        ? String(record.id)
        : `${index}-${title}`
    const rank = toFiniteNumber(record.rank)

    const proxyCover = normalizeHttpUrl(record.cover_proxy)
    const originalCover = normalizeHttpUrl(record.cover)

    movies.push({
      id,
      rank: rank && rank > 0 ? Math.round(rank) : index + 1,
      title,
      rating: rating && rating > 0 ? rating : undefined,
      ratingCount: ratingCount && ratingCount > 0 ? Math.round(ratingCount) : undefined,
      subtitle:
        typeof record.card_subtitle === 'string' && record.card_subtitle.trim()
          ? record.card_subtitle.trim()
          : undefined,
      description:
        typeof record.description === 'string' && record.description.trim()
          ? record.description.trim()
          : undefined,
      cover: proxyCover ?? originalCover,
      coverFallback:
        proxyCover && originalCover && proxyCover !== originalCover ? originalCover : undefined,
      url: normalizeHttpUrl(record.url),
      tags: rawTags
        .filter((tag): tag is string => typeof tag === 'string' && Boolean(tag.trim()))
        .map((tag) => tag.trim())
        .slice(0, 4),
    })
  })

  return movies
}

export function formatDoubanRatingCount(count?: number): string {
  if (!count || count <= 0) return ''
  if (count < 10000) return String(count)
  const value = count / 10000
  const text = value >= 100 ? String(Math.round(value)) : value.toFixed(1).replace(/\.0$/, '')
  return `${text}万`
}
