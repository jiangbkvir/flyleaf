import { createStore, del, get, keys, set } from 'idb-keyval'
import type { WallpaperState } from '@/types'
import { STATIC_MODE } from '@/lib/platform/runtime'

const store = createStore('flyleaf-media', 'files')

export interface MediaRecord {
  id: string
  name: string
  type: string
  size: number
  blob: Blob
  createdAt: number
}

export async function saveMedia(record: MediaRecord) {
  await set(record.id, record, store)
}

export async function getMedia(id: string) {
  return (await get<MediaRecord>(id, store)) ?? null
}

export async function deleteMedia(id: string) {
  await del(id, store)
}

export async function listMediaIds() {
  return (await keys(store)) as string[]
}

const objectUrls = new Map<string, string>()

export async function resolveWallpaperUrl(wallpaper: WallpaperState): Promise<string | null> {
  if (!wallpaper.id.startsWith('custom:')) {
    return wallpaper.url ?? null
  }
  const customId = wallpaper.id.slice('custom:'.length)
  const cached = objectUrls.get(customId)
  if (cached) return cached
  const record = await getMedia(customId)
  if (!record) {
    if (wallpaper.url && !wallpaper.url.startsWith('blob:')) return wallpaper.url
    return STATIC_MODE ? null : `/api/media/${encodeURIComponent(customId)}`
  }
  const url = URL.createObjectURL(record.blob)
  objectUrls.set(customId, url)
  return url
}

export function releaseWallpaperUrl(id: string) {
  const customId = id.replace(/^custom:/, '')
  const url = objectUrls.get(customId)
  if (url) {
    URL.revokeObjectURL(url)
    objectUrls.delete(customId)
  }
}
