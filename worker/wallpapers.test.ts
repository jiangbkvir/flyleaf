import { describe, expect, it } from 'vitest'
import app from './index'
import type { Env } from './types'

const ORIGIN = 'https://nav.diaomao.icu'

function object() {
  return {
    body: new Response('0123456789abcdef').body,
    size: 16,
    httpEtag: '"etag"',
    range: null,
    writeHttpMetadata(headers: Headers) {
      headers.set('content-type', 'application/octet-stream')
    },
  }
}

function environment(
  get: R2Bucket['get'],
  fallback = () => new Response('static fallback', { status: 404 }),
) {
  return {
    DB: {} as D1Database,
    MEDIA: { get } as unknown as R2Bucket,
    ASSETS: { fetch: fallback } as unknown as Fetcher,
  } as Env
}

describe('动态壁纸 R2 路由', () => {
  it('命中对象时返回视频与安全响应头', async () => {
    let requestedKey = ''
    const env = environment(async (key) => {
      requestedKey = String(key)
      return object() as unknown as R2ObjectBody
    })

    const response = await app.request(
      `${ORIGIN}/wallpapers/dynamic/video/dusk-01.mp4`,
      undefined,
      env,
    )

    expect(requestedKey).toBe('wallpapers/dynamic/video/dusk-01.mp4')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('video/mp4')
    expect(response.headers.get('content-length')).toBe('16')
    expect(response.headers.get('cache-control')).toBe('public, max-age=2592000, immutable')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('cross-origin-resource-policy')).toBe('same-site')
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'")
    expect(await response.text()).toBe('0123456789abcdef')
  })

  it('Range 请求返回 206 与正确的区间头', async () => {
    const env = environment(async () => {
      const result = object()
      result.body = new Response('456789').body
      result.range = { offset: 4, length: 6 } as never
      return result as unknown as R2ObjectBody
    })

    const response = await app.request(
      `${ORIGIN}/wallpapers/dynamic/video/dusk-01.mp4`,
      { headers: { range: 'bytes=4-9' } },
      env,
    )

    expect(response.status).toBe(206)
    expect(response.headers.get('content-range')).toBe('bytes 4-9/16')
    expect(response.headers.get('content-length')).toBe('6')
    expect(await response.text()).toBe('456789')
  })

  it('对象不存在时回退静态资源', async () => {
    const env = environment(
      async () => null,
      () => new Response('static fallback'),
    )
    const response = await app.request(
      `${ORIGIN}/wallpapers/dynamic/video/dusk-01.mp4`,
      undefined,
      env,
    )

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('static fallback')
  })

  it('拒绝目录穿越和非 MP4 文件名', async () => {
    const env = environment(async () => null)
    for (const path of [
      '/wallpapers/dynamic/video/..%2Fsecret.mp4',
      '/wallpapers/dynamic/video/DUSK.mp4',
      '/wallpapers/dynamic/video/dusk-01.webm',
    ]) {
      const response = await app.request(`${ORIGIN}${path}`, undefined, env)
      expect(response.status).toBe(404)
    }
  })
})
