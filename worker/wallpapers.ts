import { Hono } from 'hono'
import type { Env } from './types'

const app = new Hono<{ Bindings: Env }>()
const WALLPAPER_ID = /^[a-z0-9-]{1,64}$/

function applyWallpaperSecurityHeaders(headers: Headers) {
  headers.set('x-content-type-options', 'nosniff')
  headers.set('cross-origin-resource-policy', 'same-site')
  headers.set('content-security-policy', "sandbox; default-src 'none'; media-src 'self';")
  headers.set('referrer-policy', 'no-referrer')
}

app.get('/:filename', async (c) => {
  const filename = c.req.param('filename')
  const id = filename.replace(/\.mp4$/i, '')
  if (!filename.toLowerCase().endsWith('.mp4') || !WALLPAPER_ID.test(id)) {
    return c.text('Not found', 404)
  }

  const key = `wallpapers/dynamic/video/${id}.mp4`
  const range = c.req.header('range')
  const object = await c.env.MEDIA.get(
    key,
    range ? { range: c.req.raw.headers } : undefined,
  )
  if (!object) return c.env.ASSETS.fetch(c.req.raw)

  const headers = new Headers()
  object.writeHttpMetadata(headers)
  headers.set('content-type', 'video/mp4')
  headers.set('cache-control', 'public, max-age=2592000, immutable')
  headers.set('etag', object.httpEtag)
  headers.set('accept-ranges', 'bytes')
  applyWallpaperSecurityHeaders(headers)

  if (object.range && 'offset' in object.range) {
    const offset = object.range.offset ?? 0
    const length =
      'length' in object.range && object.range.length
        ? object.range.length
        : object.size - offset
    headers.set('content-range', `bytes ${offset}-${offset + length - 1}/${object.size}`)
    headers.set('content-length', String(length))
    return new Response(object.body, { status: 206, headers })
  }

  headers.set('content-length', String(object.size))
  return new Response(object.body, { headers })
})

export default app
