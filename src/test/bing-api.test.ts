import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadBingWallpapers, BING_WALLPAPER_TTL_MS } from '@/lib/api/bing'
import type { BingWallpaper } from '@/types'

const storage = vi.hoisted(() => ({
  cache: null as { fetchedAt: number; items: BingWallpaper[] } | null,
  read: vi.fn(async () => storage.cache),
  write: vi.fn(async (cache: { fetchedAt: number; items: BingWallpaper[] }) => {
    storage.cache = cache
  }),
}))

vi.mock('@/lib/storage/bing-cache', () => ({
  readBingCache: storage.read,
  writeBingCache: storage.write,
}))

const cachedItem: BingWallpaper = {
  id: 'bing:cached',
  url: 'https://images.example/cached.jpg',
  title: '缓存壁纸',
  copyright: '缓存壁纸',
  date: '20261218',
}

function response(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

describe('Bing 壁纸缓存', () => {
  beforeEach(() => {
    storage.cache = null
    storage.read.mockClear()
    storage.write.mockClear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('缓存未过期时直接使用缓存，不请求远程接口', async () => {
    storage.cache = {
      fetchedAt: Date.now() - BING_WALLPAPER_TTL_MS / 2,
      items: [cachedItem],
    }

    await expect(loadBingWallpapers()).resolves.toEqual({
      items: [cachedItem],
      source: 'cache',
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('缓存过期时请求远程并更新缓存', async () => {
    storage.cache = { fetchedAt: Date.now() - BING_WALLPAPER_TTL_MS - 1, items: [cachedItem] }
    vi.mocked(fetch).mockResolvedValue(response({
      start_date: '20261219',
      url: 'https://images.example/today.jpg',
      copyright: '今日壁纸 (© 示例)',
    }))

    const result = await loadBingWallpapers()

    expect(result.source).toBe('remote')
    expect(result.items).toHaveLength(1)
    expect(fetch).toHaveBeenCalledTimes(8)
    expect(storage.write).toHaveBeenCalledOnce()
  })

  it('显式刷新会跳过有效缓存', async () => {
    storage.cache = { fetchedAt: Date.now(), items: [cachedItem] }
    vi.mocked(fetch).mockResolvedValue(response({
      start_date: '20261220',
      url: 'https://images.example/next.jpg',
      copyright: '新壁纸',
    }))

    const result = await loadBingWallpapers({ forceRefresh: true })

    expect(result.source).toBe('remote')
    expect(fetch).toHaveBeenCalledTimes(8)
  })
})
