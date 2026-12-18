import { describe, expect, it } from 'vitest'
import {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  matchesMediaSignature,
  mediaExtensionForType,
  mediaLimitForType,
  mediaLimitLabel,
} from '@/config/media'
import { accountScopedMediaKey } from '@/lib/storage/media-store'

describe('媒体上传限制', () => {
  it('图片与视频使用不同上限', () => {
    expect(mediaLimitForType('image/png')).toBe(MAX_IMAGE_BYTES)
    expect(mediaLimitForType('image/jpeg')).toBe(MAX_IMAGE_BYTES)
    expect(mediaLimitForType('video/mp4')).toBe(MAX_VIDEO_BYTES)
    expect(mediaLimitForType('image/svg+xml')).toBe(0)
    expect(mediaLimitForType('text/html')).toBe(0)
    expect(mediaLimitForType('image/x-png')).toBe(0)
    expect(mediaLimitForType('application/pdf')).toBe(0)
  })

  it('只为明确允许的类型分配扩展名', () => {
    expect(mediaExtensionForType('image/png')).toBe('.png')
    expect(mediaExtensionForType('video/mp4')).toBe('.mp4')
    expect(mediaExtensionForType('image/svg+xml')).toBeNull()
  })

  it('验证 MIME 对应的文件签名并拒绝 HTML 内容', () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    const html = new TextEncoder().encode('<html><script>alert(1)</script>')
    const mp4 = Uint8Array.from([
      0, 0, 0, 16, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0,
    ])
    const webm = Uint8Array.from([
      0x1a, 0x45, 0xdf, 0xa3, 0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d, 0x0a,
    ])
    const webp = Uint8Array.from([
      0x52, 0x49, 0x46, 0x46, 0x04, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ])

    expect(matchesMediaSignature('image/png', png)).toBe(true)
    expect(matchesMediaSignature('image/png', html)).toBe(false)
    expect(matchesMediaSignature('text/html', html)).toBe(false)
    expect(matchesMediaSignature('video/mp4', mp4)).toBe(true)
    expect(matchesMediaSignature('video/webm', webm)).toBe(true)
    expect(matchesMediaSignature('image/webp', webp)).toBe(true)
    expect(matchesMediaSignature('image/svg+xml', html)).toBe(false)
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
