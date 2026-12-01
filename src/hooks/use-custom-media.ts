import { useCallback, useEffect, useState } from 'react'
import { deleteMedia, getMedia, listMediaIds, saveMedia, type MediaRecord } from '@/lib/media-store'
import { createId, formatFileSize } from '@/lib/utils'
import { toast } from 'sonner'

export interface CustomMediaItem {
  id: string
  name: string
  type: string
  size: number
  url: string
  isVideo: boolean
}

const IMAGE_LIMIT = 15 * 1024 * 1024
const VIDEO_LIMIT = 50 * 1024 * 1024

export function useCustomMedia(active: boolean) {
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
        toast.error('仅支持图片或 MP4 / WebM 视频')
        return
      }
      if (isVideo && !['video/mp4', 'video/webm'].includes(file.type)) {
        toast.error('视频格式仅支持 MP4 或 WebM')
        return
      }
      const limit = isVideo ? VIDEO_LIMIT : IMAGE_LIMIT
      if (file.size > limit) {
        toast.error(`文件过大，${isVideo ? '视频' : '图片'}上限为 ${formatFileSize(limit)}`)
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
      toast.success('已保存到本机壁纸库')
    },
    [],
  )

  const remove = useCallback(async (id: string) => {
    await deleteMedia(id)
    setVersion((value) => value + 1)
    toast.success('已从本机壁纸库删除')
  }, [])

  return { items, upload, remove }
}
