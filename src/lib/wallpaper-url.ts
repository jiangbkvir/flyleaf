export interface RemoteWallpaper {
  url: string
  isVideo: boolean
  title: string
}

const VIDEO_EXTENSION = /\.(mp4|webm)$/i

export function parseRemoteWallpaperUrl(input: string): RemoteWallpaper | null {
  const value = input.trim()
  if (!value || /\s/.test(value)) return null

  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null

  let filename = ''
  try {
    filename = decodeURIComponent(url.pathname.split('/').pop() ?? '')
  } catch {
    filename = url.pathname.split('/').pop() ?? ''
  }
  const isVideo = VIDEO_EXTENSION.test(url.pathname)
  const title = filename.replace(/\.[^.]+$/, '').slice(0, 48) || url.hostname
  return { url: url.href, isVideo, title }
}
