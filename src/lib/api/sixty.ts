import { ensureExtensionHostPermission } from '@/lib/platform/extension-permissions'

export const DEFAULT_SIXTY_API = 'https://api.diaomao.icu'

export function normalizeSixtyApi(input?: string): string {
  const value = (input ?? '').trim().replace(/\/+$/, '')
  return value || DEFAULT_SIXTY_API
}

export function sixtyEndpoint(api: string | undefined, path: string): string {
  const base = normalizeSixtyApi(api)
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${cleanPath}`
}

export interface SixtyDaily {
  date: string
  day_of_week: string
  lunar_date: string
  news: { title: string; link: string }[]
  tip: string
  image: string
  cover: string
  link: string
  updated: string
  updated_at: number
}

export interface TodayInHistoryItem {
  title: string
  year: string
  description: string
  event_type: string
  link: string
}

export interface TodayInHistory {
  date: string
  month: number
  day: number
  items: TodayInHistoryItem[]
}

export interface FeedRow {
  id: string
  title: string
  link?: string
  meta?: string
  cover?: string
}

export interface FeedResult {
  rows: FeedRow[]
  daily?: SixtyDaily
}

function normalizeDailyNews(input: unknown): SixtyDaily['news'] {
  if (!Array.isArray(input)) return []
  return input
    .map((item) => {
      if (typeof item === 'string') return { title: item.trim(), link: '' }
      if (!item || typeof item !== 'object') return null
      const record = item as Record<string, unknown>
      const title = record.title ?? record.desc ?? record.content
      const link = record.link ?? record.url
      return {
        title: typeof title === 'string' ? title.trim() : '',
        link: typeof link === 'string' ? link : '',
      }
    })
    .filter((item): item is { title: string; link: string } => Boolean(item?.title))
}

function normalizeDaily(input: unknown): SixtyDaily {
  const source =
    input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
  return {
    date: typeof source.date === 'string' ? source.date : '',
    day_of_week: typeof source.day_of_week === 'string' ? source.day_of_week : '',
    lunar_date: typeof source.lunar_date === 'string' ? source.lunar_date : '',
    news: normalizeDailyNews(source.news),
    tip: typeof source.tip === 'string' ? source.tip : '',
    image: typeof source.image === 'string' ? source.image : '',
    cover: typeof source.cover === 'string' ? source.cover : '',
    link: typeof source.link === 'string' ? source.link : '',
    updated: typeof source.updated === 'string' ? source.updated : '',
    updated_at: typeof source.updated_at === 'number' ? source.updated_at : 0,
  }
}

export type SixtyFeedKind = 'daily' | 'hot' | 'history' | 'list'

export interface SixtyFeed {
  id: string
  path: string
  label: string
  kind: SixtyFeedKind
}

export const SIXTY_FEEDS: SixtyFeed[] = [
  { id: '60s', path: '/v2/60s', label: '每日 60 秒', kind: 'daily' },
  { id: 'weibo', path: '/v2/weibo', label: '微博热搜', kind: 'hot' },
  { id: 'zhihu', path: '/v2/zhihu', label: '知乎热榜', kind: 'hot' },
  { id: 'douyin', path: '/v2/douyin', label: '抖音热搜', kind: 'hot' },
  { id: 'bili', path: '/v2/bili', label: 'B站热搜', kind: 'hot' },
  { id: 'baidu', path: '/v2/baidu/hot', label: '百度热搜', kind: 'hot' },
  { id: 'rednote', path: '/v2/rednote', label: '小红书热点', kind: 'hot' },
  { id: 'toutiao', path: '/v2/toutiao', label: '头条热搜', kind: 'hot' },
  { id: 'history', path: '/v2/today-in-history', label: '历史上的今天', kind: 'history' },
  { id: 'it', path: '/v2/it-news', label: 'IT 资讯', kind: 'list' },
  { id: 'ai', path: '/v2/ai-news', label: 'AI 资讯', kind: 'list' },
]

function rowMeta(item: Record<string, unknown>): string | undefined {
  for (const key of ['hot_value', 'hot_value_desc', 'score_desc', 'score']) {
    const value = item[key]
    if (value !== undefined && value !== null && value !== '') return String(value)
  }
  if (item.created !== undefined && item.created !== null && item.created !== '') {
    return String(item.created)
  }
  return undefined
}

export function normalizeFeed(
  feedId: string,
  data: unknown,
  translate?: (key: string, params?: Record<string, string | number>) => string,
): FeedResult {
  if (feedId === '60s') {
    const daily = normalizeDaily(data)
    return {
      daily,
      rows: daily.news.map((item, index) => ({
        id: String(index),
        title: item.title,
        link: item.link,
      })),
    }
  }

  if (feedId === 'history') {
    const history = data as TodayInHistory
    const yearLabel =
      translate?.('widgets.feeds.year', { year: '' }) ===
      'widgets.feeds.year'
        ? undefined
        : translate
    return {
      rows: (history?.items ?? []).map((item, index) => ({
        id: String(index),
        title: item.title,
        link: item.link,
        meta: yearLabel
          ? yearLabel('widgets.feeds.year', { year: item.year })
          : String(item.year),
      })),
    }
  }

  if (feedId === 'ai') {
    const ai = data as { news?: { title: string; link: string; source?: string }[] }
    return {
      rows: (ai?.news ?? []).map((item, index) => ({
        id: String(index),
        title: item.title,
        link: item.link,
        meta: item.source,
      })),
    }
  }

  const list = Array.isArray(data) ? (data as Record<string, unknown>[]) : []
  return {
    rows: list.map((item, index) => ({
      id: String(index),
      title: String(item.title ?? item.desc ?? ''),
      link: typeof item.link === 'string' ? item.link : typeof item.url === 'string' ? item.url : undefined,
      meta: rowMeta(item),
      cover: typeof item.cover === 'string' ? item.cover : undefined,
    })),
  }
}

export async function fetchSixtyJson<T>(url: string, timeoutMs = 20000): Promise<T> {
  await ensureExtensionHostPermission(url)
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const payload = (await response.json()) as { data?: T } | T
    if (
      payload &&
      typeof payload === 'object' &&
      'data' in payload &&
      (payload as { data?: T }).data !== undefined
    ) {
      return (payload as { data: T }).data
    }
    return payload as T
  } finally {
    window.clearTimeout(timer)
  }
}

export async function fetchSixtyText(url: string, timeoutMs = 20000): Promise<string> {
  await ensureExtensionHostPermission(url)
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return (await response.text()).trim()
  } finally {
    window.clearTimeout(timer)
  }
}
