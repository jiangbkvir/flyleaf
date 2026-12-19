import { z } from 'zod'
import { bingWallpapersSchema } from './schema'
import { readDocument, writeDocument } from './document-store'
import {
  STORAGE_KEYS,
  markDocumentFallback,
  readDocumentFallbackGeneration,
  readLegacyBingCache,
  writeLegacyBingCache,
  type BingCache,
} from './storage'
import { sameValue } from './merge-utils'

export type { BingCache }

const bingCacheSchema = z.object({
  fetchedAt: z.number().nonnegative(),
  locale: z.enum(['zh-CN', 'zh-TW', 'en-US', 'ja-JP']).optional(),
  items: bingWallpapersSchema,
})

function readRaw(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function removeRawIfUnchanged(key: string, expected: string | null) {
  try {
    if (window.localStorage.getItem(key) === expected) {
      window.localStorage.removeItem(key)
    }
  } catch {
    // IndexedDB already holds the migrated cache.
  }
}

function legacySnapshot() {
  return {
    raw: readRaw(STORAGE_KEYS.bing),
    mark: readRaw(STORAGE_KEYS.bingFallbackAt),
    generation: readRaw(STORAGE_KEYS.bingFallbackGeneration),
  }
}

function removeLegacyIfUnchanged(snapshot: {
  raw: string | null
  mark: string | null
  generation: string | null
}) {
  removeRawIfUnchanged(STORAGE_KEYS.bing, snapshot.raw)
  removeRawIfUnchanged(STORAGE_KEYS.bingFallbackAt, snapshot.mark)
  removeRawIfUnchanged(
    STORAGE_KEYS.bingFallbackGeneration,
    snapshot.generation,
  )
}

function markAt(mark: string | null) {
  const value = Number(mark)
  return Number.isFinite(value) && value > 0 ? value : 0
}

function fallbackIsNewer(mark: string | null, updatedAt?: number) {
  const at = markAt(mark)
  return at > 0 && at >= (updatedAt ?? 0)
}

function removeSavedLegacy(
  snapshot: {
    raw: string | null
    mark: string | null
    generation: string | null
  },
  saved: BingCache,
  updatedAt: number | undefined,
) {
  if (
    readRaw(STORAGE_KEYS.bing) !== snapshot.raw ||
    readRaw(STORAGE_KEYS.bingFallbackAt) !== snapshot.mark ||
    readRaw(STORAGE_KEYS.bingFallbackGeneration) !== snapshot.generation
  ) {
    return
  }
  const rawMatches = sameValue(snapshot.raw, JSON.stringify(saved))
  const markIsOld =
    markAt(snapshot.mark) === 0 || markAt(snapshot.mark) <= (updatedAt ?? 0)
  if (rawMatches || markIsOld) removeLegacyIfUnchanged(snapshot)
}

export async function readBingCache(): Promise<BingCache | null> {
  const stored = await readDocument('bing', bingCacheSchema)
  const snapshot = legacySnapshot()
  const generationMatches =
    stored.generation === undefined ||
    readDocumentFallbackGeneration('bing') === stored.generation
  if (!generationMatches) {
    removeLegacyIfUnchanged(snapshot)
    return stored.status === 'ok' ? stored.data : null
  }
  const fallbackIsNewerThanStored =
    stored.status === 'ok' && fallbackIsNewer(snapshot.mark, stored.updatedAt)
  if (stored.status === 'ok' && !fallbackIsNewerThanStored) {
    removeLegacyIfUnchanged(snapshot)
    return stored.data
  }

  const legacy = readLegacyBingCache()
  if (!legacy) return stored.status === 'ok' ? stored.data : null

  let expectedRevision = stored.revision ?? 0
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const migrated = await writeDocument<BingCache>('bing', legacy, {
      expectedRevision,
    })
    if (migrated.ok) {
      removeLegacyIfUnchanged(snapshot)
      return migrated.data ?? legacy
    }
    if (migrated.reason === 'reset') {
      const latest = await readDocument('bing', bingCacheSchema)
      return latest.status === 'ok' ? latest.data : null
    }
    if (migrated.reason !== 'conflict') return legacy
    const latest = await readDocument('bing', bingCacheSchema)
    if (latest.status === 'ok' && latest.data) {
      if (sameValue(latest.data, legacy)) {
        removeLegacyIfUnchanged(snapshot)
        return latest.data
      }
      if (!fallbackIsNewer(snapshot.mark, latest.updatedAt)) {
        removeLegacyIfUnchanged(snapshot)
        return latest.data
      }
      expectedRevision = latest.revision ?? 0
      continue
    }
    expectedRevision = latest.revision ?? 0
  }
  return legacy
}

export async function writeBingCache(cache: BingCache) {
  const snapshot = legacySnapshot()
  const result = await writeDocument<BingCache>('bing', cache, {
    merge: (current, incoming) => {
      const currentCache = current as BingCache | undefined
      return currentCache && currentCache.fetchedAt > incoming.fetchedAt
        ? currentCache
        : incoming
    },
  })
  if (result.ok) {
    removeSavedLegacy(snapshot, result.data ?? cache, result.updatedAt)
    return
  }
  if (result.reason !== 'reset') {
    writeLegacyBingCache(cache)
    markDocumentFallback('bing', Date.now(), result.generation)
  }
}
