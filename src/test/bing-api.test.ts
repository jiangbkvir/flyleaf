import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadBingWallpapers, BING_WALLPAPER_TTL_MS } from '@/lib/api/bing'
import type { BingWallpaper } from '@/types'

const storage = vi.hoisted(() => ({
  cache: null as {
    fetchedAt: number
    locale?: 'zh-CN' | 'zh-TW' | 'en-US' | 'ja-JP'
    items: BingWallpaper[]
  } | null,
  read: vi.fn(async () => storage.cache),
  write: vi.fn(
    async (cache: {
      fetchedAt: number
      locale?: 'zh-CN' | 'zh-TW' | 'en-US' | 'ja-JP'
      items: BingWallpaper[]
    }) => {
      storage.cache = cache
    },
  ),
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
    expect(storage.write).toHaveBeenCalledWith(
      expect.objectContaining({ locale: 'zh-CN' }),
    )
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

  it('按当前语言请求对应市场并写入语言缓存', async () => {
    vi.mocked(fetch).mockResolvedValue(response({
      start_date: '20261221',
      url: 'https://images.example/en.jpg',
      copyright: 'Misty valley (© Example)',
    }))

    await loadBingWallpapers({ locale: 'en-US' })

    for (const call of vi.mocked(fetch).mock.calls) {
      expect(String(call[0])).toContain('mkt=en-US')
    }
    expect(storage.write).toHaveBeenCalledWith(
      expect.objectContaining({ locale: 'en-US' }),
    )
  })

  it('切换语言时不会复用其他语言的缓存', async () => {
    storage.cache = {
      fetchedAt: Date.now(),
      locale: 'zh-CN',
      items: [cachedItem],
    }
    vi.mocked(fetch).mockResolvedValue(response({
      start_date: '20261222',
      url: 'https://images.example/ja.jpg',
      copyright: '霧の谷 (© Example)',
    }))

    await expect(loadBingWallpapers({ locale: 'ja-JP' })).resolves.toMatchObject({
      source: 'remote',
    })
    expect(fetch).toHaveBeenCalledTimes(8)
  })

  it('没有语言标记的旧缓存仅由简体中文复用', async () => {
    storage.cache = { fetchedAt: Date.now(), items: [cachedItem] }

    await expect(loadBingWallpapers({ locale: 'zh-CN' })).resolves.toEqual({
      items: [cachedItem],
      source: 'cache',
    })
    expect(fetch).not.toHaveBeenCalled()

    vi.mocked(fetch).mockResolvedValue(response({
      start_date: '20261223',
      url: 'https://images.example/tw.jpg',
      copyright: '晨霧山谷 (© Example)',
    }))
    await expect(loadBingWallpapers({ locale: 'zh-TW' })).resolves.toMatchObject({
      source: 'remote',
    })
    expect(fetch).toHaveBeenCalledTimes(8)
  })

  it('非简体中文远程失败时不使用中文快照', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('offline'))

    await expect(loadBingWallpapers({ locale: 'en-US' })).resolves.toEqual({
      items: [],
      source: 'none',
    })
    expect(fetch).toHaveBeenCalledTimes(8)
  })

  it('简体中文远程失败时回退中文快照', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/data/bing-wallpapers.json')) {
        return response([cachedItem])
      }
      throw new Error('offline')
    })

    await expect(loadBingWallpapers({ locale: 'zh-CN' })).resolves.toEqual({
      items: [cachedItem],
      source: 'snapshot',
    })
    expect(fetch).toHaveBeenCalledTimes(9)
  })
})
