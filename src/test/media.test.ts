import { describe, expect, it } from 'vitest'
import {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  mediaLimitForType,
  mediaLimitLabel,
} from '@/config/media'
import { accountScopedMediaKey } from '@/lib/storage/media-store'

describe('媒体上传限制', () => {
  it('图片与视频使用不同上限', () => {
    expect(mediaLimitForType('image/png')).toBe(MAX_IMAGE_BYTES)
    expect(mediaLimitForType('image/jpeg')).toBe(MAX_IMAGE_BYTES)
    expect(mediaLimitForType('video/mp4')).toBe(MAX_VIDEO_BYTES)
    expect(mediaLimitForType('application/pdf')).toBe(0)
  })

  it('返回可读的上限提示', () => {
    expect(mediaLimitLabel('image/webp')).toBe('图片上限 10MB')
    expect(mediaLimitLabel('video/webm')).toBe('视频上限 30MB')
    expect(mediaLimitLabel('text/plain')).toContain('仅支持')
  })

  it('云端媒体缓存按账户隔离，账户和媒体 ID 的组合不会互相覆盖', () => {
    expect(accountScopedMediaKey('alice', 'wallpaper')).toBe('5:alicewallpaper')
    expect(accountScopedMediaKey('alice', 'wallpaper')).not.toBe(
      accountScopedMediaKey('bob', 'wallpaper'),
    )
    expect(accountScopedMediaKey('alice', 'wallpaper')).not.toBe(
      accountScopedMediaKey('alice', 'other'),
    )
  })
})
