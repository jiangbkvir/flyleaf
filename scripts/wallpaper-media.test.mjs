// @vitest-environment node

import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import {
  dynamicWallpaperObjectKey,
  dynamicWallpaperUploadPath,
  mediaBucketNameFromConfig,
} from './wallpaper-media.mjs'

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

  it('从 Wrangler 配置读取 MEDIA 桶并生成上传目标', async () => {
    const config = JSON.parse(
      await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8'),
    )

    expect(mediaBucketNameFromConfig(config)).toBe('flyleaf-media')
    expect(
      dynamicWallpaperUploadPath('flyleaf-media', 'dusk-01.mp4'),
    ).toBe('flyleaf-media/wallpapers/dynamic/video/dusk-01.mp4')
  })

  it('拒绝缺少 MEDIA 绑定或非法桶名', () => {
    expect(() => mediaBucketNameFromConfig({ r2_buckets: [] })).toThrow()
    expect(() =>
      mediaBucketNameFromConfig({
        r2_buckets: [{ binding: 'MEDIA', bucket_name: '../wallpapers' }],
      }),
    ).toThrow()
    expect(() =>
      dynamicWallpaperUploadPath('wallpapers', 'dusk-01.mp4'),
    ).not.toThrow()
    expect(() =>
      dynamicWallpaperUploadPath('../../wallpapers', 'dusk-01.mp4'),
    ).toThrow()
  })
})
