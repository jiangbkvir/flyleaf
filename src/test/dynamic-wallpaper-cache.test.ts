import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_DYNAMIC_CACHE_BYTES,
  clearDynamicWallpaperCache,
  resolveDynamicWallpaperUrl,
  selectCacheEvictions,
  type CachedVideo,
} from '@/lib/storage/dynamic-wallpaper-cache'

const databases = vi.hoisted(() => new Map<string, Map<string, unknown>>())

vi.mock('idb-keyval', () => ({
  createStore: (database: string, store: string) => `${database}/${store}`,
  get: async (key: string, store: string) => databases.get(store)?.get(key),
  set: async (key: string, value: unknown, store: string) => {
    if (!databases.has(store)) databases.set(store, new Map())
    databases.get(store)?.set(key, value)
  },
  del: async (key: string, store: string) => databases.get(store)?.delete(key),
  keys: async (store: string) => [...(databases.get(store)?.keys() ?? [])],
}))

function video(url: string, size: number, lastUsedAt: number): CachedVideo {
  return { url, size, lastUsedAt, blob: new Blob() }
}

describe('动态壁纸缓存清理', () => {
  let objectUrlNumber = 0

  beforeEach(() => {
    databases.clear()
    objectUrlNumber = 0
    vi.stubGlobal('fetch', vi.fn())
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = vi.fn(() => `blob:dynamic-${++objectUrlNumber}`)
      static revokeObjectURL = vi.fn()
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('按最近使用时间优先清理旧缓存', () => {
    const records = [
      video('new', 40, 3),
      video('old', 30, 1),
      video('middle', 30, 2),
    ]
    expect(selectCacheEvictions(records, 40, 100).map((item) => item.url)).toEqual([
      'old',
      'middle',
    ])
  })

  it('容量足够时不清理', () => {
    expect(selectCacheEvictions([video('cached', 20, 1)], 30, 100)).toEqual([])
  })

  it('单文件超过上限时返回空列表，由写入逻辑放弃缓存', () => {
    expect(selectCacheEvictions([], MAX_DYNAMIC_CACHE_BYTES + 1)).toEqual([])
  })

  it('清理时阻止未完成下载回写，并保留清理后同 URL 的新请求', async () => {
    const downloads: Array<(response: Response) => void> = []
    vi.mocked(fetch).mockImplementation(() => new Promise((resolve) => {
      downloads.push(resolve)
    }))

    const staleRequest = resolveDynamicWallpaperUrl('https://cdn.example/loop.mp4')
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
    await clearDynamicWallpaperCache()

    const freshRequest = resolveDynamicWallpaperUrl('https://cdn.example/loop.mp4')
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
    downloads[0]?.({ ok: true, blob: async () => new Blob(['stale']) } as Response)
    await expect(staleRequest).rejects.toThrow('动态壁纸缓存已清理')

    downloads[1]?.({ ok: true, blob: async () => new Blob(['fresh']) } as Response)
    const freshUrl = await freshRequest

    expect(freshUrl).toBe('blob:dynamic-1')
    expect(await resolveDynamicWallpaperUrl('https://cdn.example/loop.mp4')).toBe(freshUrl)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect([...databases.values()].flatMap((database) => [...database.keys()])).toEqual([
      'https://cdn.example/loop.mp4',
    ])
  })
})
