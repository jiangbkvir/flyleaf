import { createStore, del, get, keys, set } from 'idb-keyval'
import { translateCurrent } from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'

const cache = createStore('flyleaf-wallpaper-cache', 'videos')
export const MAX_DYNAMIC_CACHE_BYTES = 512 * 1024 * 1024

export interface CachedVideo {
  url: string
  blob: Blob
  size: number
  lastUsedAt: number
}

const objectUrls = new Map<string, { objectUrl: string; users: number }>()
const pendingRequests = new Map<string, Promise<string>>()
let writeQueue = Promise.resolve()
let cacheClearTask = Promise.resolve()
let cacheEpoch = 0

function queueCacheWrite(operation: () => Promise<void>) {
  const queued = writeQueue.then(operation)
  writeQueue = queued.catch(() => undefined)
  return queued
}

export function selectCacheEvictions(
  records: CachedVideo[],
  incomingSize: number,
  maxBytes = MAX_DYNAMIC_CACHE_BYTES,
) {
  let total = records.reduce((sum, item) => sum + item.size, 0)
  const evicted: CachedVideo[] = []
  for (const item of [...records].sort(
    (left, right) => left.lastUsedAt - right.lastUsedAt,
  )) {
    if (total + incomingSize <= maxBytes) break
    evicted.push(item)
    total -= item.size
  }
  return total + incomingSize <= maxBytes ? evicted : []
}

async function saveCachedVideo(record: CachedVideo, epoch: number) {
  await queueCacheWrite(async () => {
    if (epoch !== cacheEpoch) return
    if (record.size > MAX_DYNAMIC_CACHE_BYTES) return
    const ids = (await keys(cache)) as string[]
    const records = (
      await Promise.all(ids.map((id) => get<CachedVideo>(id, cache)))
    ).filter((item): item is CachedVideo => Boolean(item))
    for (const item of selectCacheEvictions(records, record.size)) {
      if (epoch !== cacheEpoch) return
      await del(item.url, cache)
    }
    if (epoch !== cacheEpoch) return
    await set(record.url, record, cache)
  })
}

export async function resolveDynamicWallpaperUrl(url: string): Promise<string> {
  const epoch = cacheEpoch
  const existingUrl = objectUrls.get(url)
  if (existingUrl) {
    existingUrl.users += 1
    return existingUrl.objectUrl
  }
  let pending = pendingRequests.get(url)

  if (!pending) {
    pending = (async () => {
      await cacheClearTask
      if (epoch !== cacheEpoch) {
        throw new LocalizedError(
          translateCurrent('storage.dynamicCacheCleared'),
        )
      }
      const cached = await get<CachedVideo>(url, cache)
      let blob = cached?.blob
      if (epoch !== cacheEpoch) {
        throw new LocalizedError(
          translateCurrent('storage.dynamicCacheCleared'),
        )
      }
      if (cached) {
        await queueCacheWrite(async () => {
          if (epoch !== cacheEpoch) return
          await set(url, { ...cached, lastUsedAt: Date.now() }, cache)
        })
      } else {
        const response = await fetch(url, { cache: 'no-store' })
        if (!response.ok) {
          throw new LocalizedError(
            translateCurrent('storage.dynamicDownloadFailed'),
          )
        }
        blob = await response.blob()
        if (epoch !== cacheEpoch) {
          throw new LocalizedError(
            translateCurrent('storage.dynamicCacheCleared'),
          )
        }
        await saveCachedVideo({ url, blob, size: blob.size, lastUsedAt: Date.now() }, epoch)
      }
      if (epoch !== cacheEpoch) {
        throw new LocalizedError(
          translateCurrent('storage.dynamicCacheCleared'),
        )
      }
      if (!blob) {
        throw new LocalizedError(
          translateCurrent('storage.dynamicDataUnavailable'),
        )
      }
      const objectUrl = URL.createObjectURL(blob)
      objectUrls.set(url, { objectUrl, users: 0 })
      return objectUrl
    })()
    pendingRequests.set(url, pending)
  }
  try {
    const objectUrl = await pending
    const record = objectUrls.get(url)
    if (!record) {
      throw new LocalizedError(
        translateCurrent('storage.dynamicDataReleased'),
      )
    }
    record.users += 1
    return objectUrl
  } finally {
    if (pendingRequests.get(url) === pending) pendingRequests.delete(url)
  }
}

export function releaseDynamicWallpaperUrl(url: string) {
  const record = objectUrls.get(url)
  if (!record) return
  record.users -= 1
  if (record.users > 0) return
  URL.revokeObjectURL(record.objectUrl)
  objectUrls.delete(url)
}

export async function clearDynamicWallpaperCache() {
  cacheEpoch += 1
  pendingRequests.clear()
  objectUrls.forEach((record) => URL.revokeObjectURL(record.objectUrl))
  objectUrls.clear()
  const clearTask = queueCacheWrite(async () => {
    const ids = (await keys(cache)) as string[]
    await Promise.all(ids.map((id) => del(id, cache)))
  })
  cacheClearTask = clearTask
  await clearTask
}
