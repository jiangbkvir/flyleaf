import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BingWallpaper } from '@/types'
import { STORAGE_KEYS } from '@/lib/storage/storage'

const documents = vi.hoisted(() => ({
  read: vi.fn(),
  write: vi.fn(),
}))

vi.mock('@/lib/storage/document-store', () => ({
  readDocument: documents.read,
  writeDocument: documents.write,
}))

import {
  readBingCache,
  writeBingCache,
  type BingCache,
} from '@/lib/storage/bing-cache'

const item: BingWallpaper = {
  id: 'bing:20261219',
  url: 'https://images.example/20261219.jpg',
  title: '晨雾山谷',
  copyright: '晨雾山谷 (© 示例)',
  date: '20261219',
}

const cache: BingCache = {
  fetchedAt: 1_700_000_000_000,
  items: [item],
}

const newerCache: BingCache = {
  fetchedAt: 1_700_000_000_500,
  items: [{ ...item, id: 'bing:20261220', url: 'https://images.example/20261220.jpg' }],
}

function legacyRaw(value: BingCache) {
  return JSON.stringify(value)
}

beforeEach(() => {
  window.localStorage.clear()
  documents.read.mockReset()
  documents.write.mockReset()
  documents.read.mockResolvedValue({ status: 'missing', data: null })
  documents.write.mockResolvedValue({ ok: true })
})

describe('必应壁纸 IndexedDB 缓存', () => {
  it('IndexedDB 缓存有效时直接返回', async () => {
    documents.read.mockResolvedValue({
      status: 'ok',
      data: cache,
      updatedAt: 1_700_000_000_100,
    })

    await expect(readBingCache()).resolves.toEqual(cache)
    expect(documents.write).not.toHaveBeenCalled()
  })

  it('保留缓存所属语言', async () => {
    const localizedCache: BingCache = { ...cache, locale: 'ja-JP' }
    documents.read.mockResolvedValue({
      status: 'ok',
      data: localizedCache,
      updatedAt: 1_700_000_000_100,
    })

    await expect(readBingCache()).resolves.toEqual(localizedCache)
    expect(documents.write).not.toHaveBeenCalled()
  })

  it('IndexedDB 缓存更新时清理较早的回退缓存', async () => {
    documents.read.mockResolvedValue({
      status: 'ok',
      data: cache,
      updatedAt: 1_700_000_000_100,
    })
    window.localStorage.setItem(STORAGE_KEYS.bing, legacyRaw(cache))
    window.localStorage.setItem(STORAGE_KEYS.bingFallbackAt, '1700000000100')

    await expect(readBingCache()).resolves.toEqual(cache)
    expect(window.localStorage.getItem(STORAGE_KEYS.bing)).toBeNull()
    expect(
      window.localStorage.getItem(STORAGE_KEYS.bingFallbackAt),
    ).toBeNull()
  })

  it('迁移旧 localStorage 缓存后删除旧键', async () => {
    window.localStorage.setItem(STORAGE_KEYS.bing, legacyRaw(cache))

    await expect(readBingCache()).resolves.toEqual(cache)
    expect(documents.write).toHaveBeenCalledWith('bing', cache, {
      expectedRevision: 0,
    })
    expect(window.localStorage.getItem(STORAGE_KEYS.bing)).toBeNull()
  })

  it('迁移旧 localStorage 缓存时保留语言标记', async () => {
    const localizedCache: BingCache = { ...cache, locale: 'en-US' }
    window.localStorage.setItem(
      STORAGE_KEYS.bing,
      legacyRaw(localizedCache),
    )

    await expect(readBingCache()).resolves.toEqual(localizedCache)
    expect(documents.write).toHaveBeenCalledWith('bing', localizedCache, {
      expectedRevision: 0,
    })
    expect(window.localStorage.getItem(STORAGE_KEYS.bing)).toBeNull()
  })

  it('回退副本更新时优先恢复并写回 IndexedDB', async () => {
    documents.read.mockResolvedValue({
      status: 'ok',
      data: cache,
      updatedAt: 1_700_000_000_100,
    })
    window.localStorage.setItem(STORAGE_KEYS.bing, legacyRaw(newerCache))
    window.localStorage.setItem(STORAGE_KEYS.bingFallbackAt, '1700000000500')

    await expect(readBingCache()).resolves.toEqual(newerCache)
    expect(documents.write).toHaveBeenCalledWith('bing', newerCache, {
      expectedRevision: 0,
    })
    expect(window.localStorage.getItem(STORAGE_KEYS.bing)).toBeNull()
    expect(
      window.localStorage.getItem(STORAGE_KEYS.bingFallbackAt),
    ).toBeNull()
  })

  it('写入失败时保留 localStorage 回退副本与时间标记', async () => {
    documents.write.mockResolvedValue({ ok: false, reason: 'quota' })

    await writeBingCache(cache)

    expect(window.localStorage.getItem(STORAGE_KEYS.bing)).toBe(
      legacyRaw(cache),
    )
    expect(
      Number(window.localStorage.getItem(STORAGE_KEYS.bingFallbackAt)),
    ).toBeGreaterThan(0)
  })

  it('重置代际不匹配的缓存不会覆盖新缓存', async () => {
    documents.read.mockResolvedValue({
      status: 'ok',
      data: cache,
      updatedAt: 1_700_000_000_100,
      revision: 2,
      generation: 5,
    })
    window.localStorage.setItem(STORAGE_KEYS.bing, legacyRaw(newerCache))
    window.localStorage.setItem(
      STORAGE_KEYS.bingFallbackAt,
      '1700000000500',
    )
    window.localStorage.setItem(
      STORAGE_KEYS.bingFallbackGeneration,
      '4',
    )

    await expect(readBingCache()).resolves.toEqual(cache)
    expect(documents.write).not.toHaveBeenCalled()
    expect(window.localStorage.getItem(STORAGE_KEYS.bing)).toBeNull()
    expect(
      window.localStorage.getItem(STORAGE_KEYS.bingFallbackGeneration),
    ).toBeNull()
  })

  it('写入失败时记录缓存所属代际', async () => {
    documents.write.mockResolvedValue({
      ok: false,
      reason: 'quota',
      generation: 6,
    })

    await writeBingCache(cache)

    expect(
      window.localStorage.getItem(STORAGE_KEYS.bingFallbackGeneration),
    ).toBe('6')
  })

  it('旧缓存损坏时不迁移并返回空值', async () => {
    window.localStorage.setItem(STORAGE_KEYS.bing, '{"items":[]}')

    await expect(readBingCache()).resolves.toBeNull()
    expect(documents.write).not.toHaveBeenCalled()
  })
})
