import {
  readBingCache,
  writeBingCache,
  type BingCache,
} from '@/lib/storage/bing-cache'
import { bingWallpapersSchema } from '@/lib/storage/schema'
import { publicAsset } from '@/lib/platform/runtime'
import { currentLocale, translateCurrent } from '@/lib/i18n/current'
import type { BingWallpaper, SupportedLocale } from '@/types'

const SOURCE = 'https://bing.biturl.top/?resolution=1920&format=json&mkt=zh-CN&index='
export const BING_WALLPAPER_TTL_MS = 30 * 60 * 1000
const SNAPSHOT_LOCALE: SupportedLocale = 'zh-CN'

interface BingResponse {
  start_date?: string
  end_date?: string
  url?: string
  copyright?: string
}

function normalize(item: BingResponse, index: number): BingWallpaper | null {
  if (!item.url) return null
  const fallback = translateCurrent('api.bingWallpaperFallback')
  const copyright = item.copyright || fallback
  const title = copyright.split(' (')[0]?.trim() || fallback
  return {
    id: `bing:${item.start_date || index}`,
    url: item.url.startsWith('http') ? item.url : `https://www.bing.com${item.url}`,
    title,
    copyright,
    date: item.start_date || item.end_date || '',
  }
}

function sourceUrl(locale: SupportedLocale, index: number): string {
  return `${SOURCE}${index}&mkt=${encodeURIComponent(locale)}`
}

function cacheMatchesLocale(cache: BingCache, locale: SupportedLocale): boolean {
  return cache.locale ? cache.locale === locale : locale === SNAPSHOT_LOCALE
}

async function fetchRemote(locale: SupportedLocale): Promise<BingWallpaper[]> {
  const indices = Array.from({ length: 8 }, (_, index) => index)
  const responses = await Promise.allSettled(
    indices.map(async (index) => {
      const response = await fetch(sourceUrl(locale, index), {
        cache: 'no-store',
      })
      if (!response.ok) throw new Error(`Bing ${response.status}`)
      return (await response.json()) as BingResponse
    }),
  )
  const items = responses
    .flatMap((result, index) =>
      result.status === 'fulfilled' ? [normalize(result.value, index)] : [],
    )
    .filter((item): item is BingWallpaper => Boolean(item))
  return [...new Map(items.map((item) => [item.id, item])).values()].sort((a, b) =>
    b.date.localeCompare(a.date),
  )
}

async function fetchSnapshot(): Promise<BingWallpaper[]> {
  const response = await fetch(publicAsset('/data/bing-wallpapers.json'), { cache: 'no-cache' })
  if (!response.ok) return []
  const parsed = bingWallpapersSchema.safeParse(await response.json())
  return parsed.success ? parsed.data : []
}

export async function loadBingWallpapers(
  options: { forceRefresh?: boolean; locale?: SupportedLocale } = {},
) {
  const locale = options.locale ?? currentLocale()
  const cache = await readBingCache()
  const usableCache =
    cache && cache.items.length > 0 && cacheMatchesLocale(cache, locale)
      ? cache
      : null
  const cacheAge = usableCache
    ? Date.now() - usableCache.fetchedAt
    : Number.POSITIVE_INFINITY
  if (
    !options.forceRefresh &&
    usableCache &&
    cacheAge >= 0 &&
    cacheAge < BING_WALLPAPER_TTL_MS
  ) {
    return { items: usableCache.items, source: 'cache' as const }
  }
  try {
    const items = await fetchRemote(locale)
    if (items.length === 0) throw new Error('empty')
    await writeBingCache({ fetchedAt: Date.now(), locale, items })
    return { items, source: 'remote' as const }
  } catch {
    if (usableCache) {
      return { items: usableCache.items, source: 'cache' as const }
    }
    if (locale !== SNAPSHOT_LOCALE) {
      return { items: [], source: 'none' as const }
    }
    try {
      const items = await fetchSnapshot()
      if (items.length > 0) return { items, source: 'snapshot' as const }
    } catch {
      // ignore
    }
    return { items: [], source: 'none' as const }
  }
}
