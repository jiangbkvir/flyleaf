import { createStore, del, get, keys, set } from 'idb-keyval'
import type { WallpaperState } from '@/types'
import { STATIC_MODE } from '@/lib/platform/runtime'
import { IS_EXTENSION_BUILD } from '@/lib/platform/runtime'
import { getExtensionAccessToken } from '@/lib/platform/extension'

const EXTENSION_API_BASE = 'https://nav.diaomao.icu'

const store = createStore('flyleaf-media', 'files')
const privateCloudStore = createStore('flyleaf-private-media', 'files')

export interface MediaRecord {
  id: string
  name: string
  type: string
  size: number
  blob: Blob
  createdAt: number
}

export function accountScopedMediaKey(userId: string, mediaId: string) {
  return `${userId.length}:${userId}${mediaId}`
}

function accountMediaPrefix(userId: string) {
  return `${userId.length}:${userId}`
}

function isLegacyCloudMedia(record: MediaRecord | null, id: string) {
  return Boolean(record?.name.startsWith(`cloud-${id}.`))
}

const cloudCacheEpochs = new Map<string, number>()
const cloudCacheQueues = new Map<string, Promise<void>>()

function currentCloudCacheEpoch(userId: string) {
  return cloudCacheEpochs.get(userId) ?? 0
}

function queueCloudCacheOperation(userId: string, operation: () => Promise<void>) {
  const previous = cloudCacheQueues.get(userId) ?? Promise.resolve()
  const queued = previous.catch(() => undefined).then(operation)
  cloudCacheQueues.set(userId, queued.catch(() => undefined))
  return queued
}

export async function saveCloudMediaCache(
  userId: string,
  record: MediaRecord,
  expectedEpoch?: number,
) {
  let saved = false
  await queueCloudCacheOperation(userId, async () => {
    if (expectedEpoch !== undefined && expectedEpoch !== currentCloudCacheEpoch(userId)) return
    await set(accountScopedMediaKey(userId, record.id), record, privateCloudStore)
    saved = true
  })
  return saved
}

export async function getCloudMediaCache(userId: string, id: string) {
  return (await get<MediaRecord>(accountScopedMediaKey(userId, id), privateCloudStore)) ?? null
}

export async function clearCloudMediaCache(userId: string) {
  cloudCacheEpochs.set(userId, currentCloudCacheEpoch(userId) + 1)
  const prefix = accountMediaPrefix(userId)
  for (const [key, url] of objectUrls) {
    if (key.startsWith(prefix)) {
      URL.revokeObjectURL(url)
      objectUrls.delete(key)
    }
  }
  await queueCloudCacheOperation(userId, async () => {
    const ids = (await keys(privateCloudStore)) as string[]
    await Promise.all(
      ids.filter((id) => id.startsWith(prefix)).map((id) => del(id, privateCloudStore)),
    )
  })
}

export async function clearLegacyCloudMediaCache() {
  if (!IS_EXTENSION_BUILD) return
  const ids = (await keys(store)) as string[]
  const records = await Promise.all(
    ids.map(async (id) => ({ id, record: await get<MediaRecord>(id, store) })),
  )
  await Promise.all(
    records
      .filter(({ id, record }) => isLegacyCloudMedia(record ?? null, id))
      .map(({ id }) => del(id, store)),
  )
}

export async function saveMedia(record: MediaRecord) {
  await set(record.id, record, store)
}

export async function getMedia(id: string) {
  const record = (await get<MediaRecord>(id, store)) ?? null
  if (IS_EXTENSION_BUILD && isLegacyCloudMedia(record, id)) {
    await del(id, store)
    return null
  }
  return record
}

export async function deleteMedia(id: string) {
  await del(id, store)
}

export async function listMediaIds() {
  const ids = (await keys(store)) as string[]
  if (!IS_EXTENSION_BUILD) return ids
  const records = await Promise.all(ids.map(async (id) => ({ id, record: await getMedia(id) })))
  return records.filter(({ record }) => Boolean(record)).map(({ id }) => id)
}

async function downloadCloudMedia(userId: string, id: string, expectedEpoch: number) {
  if (expectedEpoch !== currentCloudCacheEpoch(userId)) return null
  const accessToken = await getExtensionAccessToken()
  if (!accessToken || expectedEpoch !== currentCloudCacheEpoch(userId)) return null
  const response = await fetch(`${EXTENSION_API_BASE}/api/media/${encodeURIComponent(id)}`, {
    headers: { authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
    credentials: 'omit',
  })
  if (!response.ok) return null
  const blob = await response.blob()
  if (expectedEpoch !== currentCloudCacheEpoch(userId)) return null
  const type = response.headers.get('content-type') || blob.type || 'application/octet-stream'
  const extension = type.split('/')[1]?.split(';')[0] || 'bin'
  const record: MediaRecord = {
    id,
    name: `cloud-${id}.${extension}`,
    type,
    size: blob.size,
    blob,
    createdAt: Date.now(),
  }
  return (await saveCloudMediaCache(userId, record, expectedEpoch)) ? record : null
}

const objectUrls = new Map<string, string>()

export async function resolveCustomMediaUrl(
  customId: string,
  accountId?: string,
  directUrl?: string | null,
): Promise<string | null> {
  const objectUrlKey =
    IS_EXTENSION_BUILD && accountId
      ? accountScopedMediaKey(accountId, customId)
      : `local:${customId}`
  const cloudEpoch = accountId ? currentCloudCacheEpoch(accountId) : 0
  const cached = objectUrls.get(objectUrlKey)
  if (cached) return cached
  const localRecord = await getMedia(customId)
  const record = localRecord ??
    (IS_EXTENSION_BUILD && accountId
      ? (await getCloudMediaCache(accountId, customId)) ??
        (await downloadCloudMedia(accountId, customId, cloudEpoch))
      : null)
  if (
    IS_EXTENSION_BUILD &&
    accountId &&
    !localRecord &&
    cloudEpoch !== currentCloudCacheEpoch(accountId)
  ) {
    return null
  }
  if (!record) {
    if (directUrl && !directUrl.startsWith('blob:')) return directUrl
    return STATIC_MODE
      ? null
      : `${IS_EXTENSION_BUILD ? EXTENSION_API_BASE : ''}/api/media/${encodeURIComponent(customId)}`
  }
  const url = URL.createObjectURL(record.blob)
  objectUrls.set(objectUrlKey, url)
  return url
}

export async function resolveCustomMediaBlob(
  customId: string,
  accountId?: string,
): Promise<Blob | null> {
  const cloudEpoch = accountId ? currentCloudCacheEpoch(accountId) : 0
  const localRecord = await getMedia(customId)
  const record =
    localRecord ??
    (IS_EXTENSION_BUILD && accountId
      ? (await getCloudMediaCache(accountId, customId)) ??
        (await downloadCloudMedia(accountId, customId, cloudEpoch))
      : null)
  if (
    IS_EXTENSION_BUILD &&
    accountId &&
    !localRecord &&
    cloudEpoch !== currentCloudCacheEpoch(accountId)
  ) {
    return null
  }
  if (record) return record.blob
  if (STATIC_MODE) return null
  const url = `${IS_EXTENSION_BUILD ? EXTENSION_API_BASE : ''}/api/media/${encodeURIComponent(customId)}`
  const response = await fetch(url, {
    credentials: IS_EXTENSION_BUILD ? 'omit' : 'include',
    cache: 'no-store',
  })
  return response.ok ? response.blob() : null
}

export async function resolveWallpaperUrl(
  wallpaper: WallpaperState,
  accountId?: string,
): Promise<string | null> {
  if (!wallpaper.id.startsWith('custom:')) {
    return wallpaper.url ?? null
  }
  return resolveCustomMediaUrl(
    wallpaper.id.slice('custom:'.length),
    accountId,
    wallpaper.url,
  )
}

export function releaseCustomMediaUrl(customId: string, accountId?: string) {
  const objectUrlKey =
    IS_EXTENSION_BUILD && accountId
      ? accountScopedMediaKey(accountId, customId)
      : `local:${customId}`
  const url = objectUrls.get(objectUrlKey)
  if (url) {
    URL.revokeObjectURL(url)
    objectUrls.delete(objectUrlKey)
  }
}

export function releaseWallpaperUrl(id: string, accountId?: string) {
  releaseCustomMediaUrl(id.replace(/^custom:/, ''), accountId)
}
