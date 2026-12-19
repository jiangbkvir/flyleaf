import { createStore, del, get, set } from 'idb-keyval'
import { z } from 'zod'
import type { AdminNotesSnapshot } from '@/types'

const CACHE_KEY = 'public:v1'
const store = createStore('flyleaf-admin-notes', 'snapshots')

const cachedSnapshotSchema = z.object({
  schemaVersion: z.literal(1),
  notes: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(1).max(80),
      body: z.string().min(1).max(4000),
      version: z.number().int().positive(),
      createdAt: z.number().int().nonnegative(),
      updatedAt: z.number().int().nonnegative(),
    }),
  ),
  revision: z.number().int().nonnegative(),
  fetchedAt: z.number().int().nonnegative(),
})

export interface CachedAdminNotesSnapshot extends AdminNotesSnapshot {
  schemaVersion: 1
  fetchedAt: number
}

let writeQueue = Promise.resolve()

function queueWrite(operation: () => Promise<void>) {
  const queued = writeQueue.then(operation).catch(() => undefined)
  writeQueue = queued
  return queued
}

function validCachedSnapshot(value: unknown): CachedAdminNotesSnapshot | null {
  const parsed = cachedSnapshotSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

export async function getAdminNotesCache(): Promise<CachedAdminNotesSnapshot | null> {
  await writeQueue
  try {
    const cached = await get<unknown>(CACHE_KEY, store)
    if (cached === undefined) return null
    const snapshot = validCachedSnapshot(cached)
    if (!snapshot) {
      await del(CACHE_KEY, store).catch(() => undefined)
    }
    return snapshot
  } catch {
    return null
  }
}

export function setAdminNotesCache(
  snapshot: AdminNotesSnapshot,
  fetchedAt = Date.now(),
): Promise<void> {
  const next = validCachedSnapshot({ ...snapshot, schemaVersion: 1, fetchedAt })
  if (!next) return Promise.resolve()

  return queueWrite(async () => {
    try {
      const existing = validCachedSnapshot(await get<unknown>(CACHE_KEY, store))
      if (existing && existing.revision > next.revision) return
      await set(CACHE_KEY, next, store)
    } catch {
      // IndexedDB is optional; the network feed remains the source of truth.
    }
  })
}

export function clearAdminNotesCache(): Promise<void> {
  return queueWrite(async () => {
    try {
      await del(CACHE_KEY, store)
    } catch {
      // IndexedDB may be unavailable in private mode.
    }
  })
}
