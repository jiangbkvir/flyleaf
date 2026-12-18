// @vitest-environment node

import { describe, expect, it } from 'vitest'
import { dynamicWallpaperObjectKey } from './wallpaper-media.mjs'

describe('动态壁纸 R2 对象键', () => {
  it('与 Worker 读取路径保持一致且不包含桶名', () => {
    expect(dynamicWallpaperObjectKey('dusk-01.mp4')).toBe(
      'wallpapers/dynamic/video/dusk-01.mp4',
    )
  })

  it('拒绝目录穿越和非法扩展名', () => {
    expect(() => dynamicWallpaperObjectKey('../secret.mp4')).toThrow()
    expect(() => dynamicWallpaperObjectKey('dusk-01.webm')).toThrow()
  })
})
