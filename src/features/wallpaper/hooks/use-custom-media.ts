import { useCallback, useEffect, useState } from 'react'
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from '@/config/media'
import { useI18n } from '@/lib/i18n'
import { deleteMedia, getMedia, listMediaIds, saveMedia, type MediaRecord } from '@/lib/storage/media-store'
import { createId, formatFileSize } from '@/lib/utils'
import { toast } from 'sonner'
import { findDuplicateMedia } from '../model/media-dedupe'
import { typedWallpaperKey } from '../model/wallpaper-display'

export interface CustomMediaItem {
  id: string
  name: string
  type: string
  size: number
  url: string
  isVideo: boolean
}

export function useCustomMedia(active: boolean) {
  const { t } = useI18n()
  const [items, setItems] = useState<CustomMediaItem[]>([])
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!active) return
    let cancelled = false
    const urls: string[] = []
    async function load() {
      const ids = await listMediaIds()
      const records = (await Promise.all(ids.map((id) => getMedia(id)))).filter(
        (record): record is MediaRecord => Boolean(record),
      )
      if (cancelled) return
      const next = records
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((record) => {
          const url = URL.createObjectURL(record.blob)
          urls.push(url)
          return {
            id: record.id,
            name: record.name,
            type: record.type,
            size: record.size,
            url,
            isVideo: record.type.startsWith('video/'),
          }
        })
      setItems(next)
    }
    void load()
    return () => {
      cancelled = true
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [active, version])

  const upload = useCallback(
    async (file: File) => {
      const isVideo = file.type.startsWith('video/')
      const isImage = file.type.startsWith('image/')
      if (!isVideo && !isImage) {
        toast.error(t(typedWallpaperKey('wallpaper.media.unsupportedType')))
        return
      }
      if (isVideo && !['video/mp4', 'video/webm'].includes(file.type)) {
        toast.error(t(typedWallpaperKey('wallpaper.media.unsupportedVideo')))
        return
      }
      const limit = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES
      if (file.size > limit) {
        toast.error(
          t(typedWallpaperKey('wallpaper.media.overLimit'), {
            size: formatFileSize(file.size),
            kind: t(
              typedWallpaperKey(
                isVideo ? 'wallpaper.media.video' : 'wallpaper.media.image',
              ),
            ),
            limit: formatFileSize(limit),
          }),
        )
        return
      }

      let duplicate: MediaRecord | null = null
      try {
        const ids = await listMediaIds()
        const records = (await Promise.all(ids.map((id) => getMedia(id)))).filter(
          (record): record is MediaRecord => Boolean(record),
        )
        duplicate = await findDuplicateMedia(records, file)
      } catch {
        // 内容查重失败时仍允许保存，避免阻断正常使用。
      }
      if (duplicate) {
        setVersion((value) => value + 1)
        toast.info(
          t(typedWallpaperKey('wallpaper.media.duplicate'), {
            name: duplicate.name,
          }),
        )
        return
      }

      const id = createId('media')
      await saveMedia({
        id,
        name: file.name,
        type: file.type,
        size: file.size,
        blob: file,
        createdAt: Date.now(),
      })
      setVersion((value) => value + 1)
      toast.success(t(typedWallpaperKey('wallpaper.media.saved')))
    },
    [t],
  )

  const remove = useCallback(async (id: string) => {
    await deleteMedia(id)
    setVersion((value) => value + 1)
    toast.success(t(typedWallpaperKey('wallpaper.media.deleted')))
  }, [t])

  return { items, upload, remove }
}
