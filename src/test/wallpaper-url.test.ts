import { describe, expect, it } from 'vitest'
import { parseRemoteWallpaperUrl } from '@/lib/model/wallpaper/wallpaper-url'

describe('远程壁纸直链', () => {
  it('识别图片与视频直链', () => {
    const image = parseRemoteWallpaperUrl('https://cdn.example.com/wallpaper.jpg')
    expect(image).toMatchObject({
      url: 'https://cdn.example.com/wallpaper.jpg',
      isVideo: false,
      title: 'wallpaper',
    })

    const video = parseRemoteWallpaperUrl('https://cdn.example.com/loop.MP4')
    expect(video?.isVideo).toBe(true)
  })

  it('拒绝非 http(s) 地址和带空白的输入', () => {
    expect(parseRemoteWallpaperUrl('ftp://example.com/a.png')).toBeNull()
    expect(parseRemoteWallpaperUrl('javascript:alert(1)')).toBeNull()
    expect(parseRemoteWallpaperUrl('https://example.com/a b.png')).toBeNull()
    expect(parseRemoteWallpaperUrl('')).toBeNull()
  })

  it('畸形百分号编码不抛错', () => {
    expect(() => parseRemoteWallpaperUrl('https://example.com/%E0%A4%A.jpg')).not.toThrow()
    expect(() => parseRemoteWallpaperUrl('https://example.com/100%.mp4')).not.toThrow()
  })
})
