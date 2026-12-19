import { readBingCache, writeBingCache } from '@/lib/storage/bing-cache'
import { bingWallpapersSchema } from '@/lib/storage/schema'
import { publicAsset } from '@/lib/platform/runtime'
import type { BingWallpaper } from '@/types'

const SOURCE = 'https://bing.biturl.top/?resolution=1920&format=json&mkt=zh-CN&index='
export const BING_WALLPAPER_TTL_MS = 30 * 60 * 1000

interface BingResponse {
  start_date?: string
  end_date?: string
  url?: string
  copyright?: string
}

function normalize(item: BingResponse, index: number): BingWallpaper | null {
  if (!item.url) return null
  const copyright = item.copyright || '必应壁纸'
  const title = copyright.split(' (')[0]?.trim() || '必应壁纸'
  return {
    id: `bing:${item.start_date || index}`,
    url: item.url.startsWith('http') ? item.url : `https://www.bing.com${item.url}`,
    title,
    copyright,
    date: item.start_date || item.end_date || '',
  }
}

async function fetchRemote(): Promise<BingWallpaper[]> {
  const indices = Array.from({ length: 8 }, (_, index) => index)
  const responses = await Promise.allSettled(
    indices.map(async (index) => {
      const response = await fetch(`${SOURCE}${index}`, { cache: 'no-store' })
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

export async function loadBingWallpapers(options: { forceRefresh?: boolean } = {}) {
  const cache = await readBingCache()
  const cacheAge = cache ? Date.now() - cache.fetchedAt : Number.POSITIVE_INFINITY
  if (
    !options.forceRefresh &&
    cache?.items.length &&
    cacheAge >= 0 &&
    cacheAge < BING_WALLPAPER_TTL_MS
  ) {
    return { items: cache.items, source: 'cache' as const }
  }
  try {
    const items = await fetchRemote()
    if (items.length === 0) throw new Error('empty')
    await writeBingCache({ fetchedAt: Date.now(), items })
    return { items, source: 'remote' as const }
  } catch {
    if (cache?.items.length) return { items: cache.items, source: 'cache' as const }
    try {
      const items = await fetchSnapshot()
      if (items.length > 0) return { items, source: 'snapshot' as const }
    } catch {
      // ignore
    }
    return { items: [], source: 'none' as const }
  }
}
