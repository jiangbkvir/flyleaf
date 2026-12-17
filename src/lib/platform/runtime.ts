const absoluteUrlPattern = /^(?:[a-z]+:)?\/\//i

function baseUrl() {
  const base = import.meta.env.BASE_URL || '/'
  return base.endsWith('/') ? base : `${base}/`
}

export const STATIC_MODE = import.meta.env.VITE_STATIC_MODE === 'true'
export const IS_EXTENSION_BUILD = import.meta.env.VITE_EXTENSION_BUILD === 'true'

export function publicAsset(path: string) {
  if (!path || absoluteUrlPattern.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path
  }
  const normalizedPath = `/${path.replace(/^\/+/, '')}`
  if (IS_EXTENSION_BUILD && normalizedPath.startsWith('/wallpapers/dynamic/video/')) {
    return `https://nav.diaomao.icu${normalizedPath}`
  }
  return `${baseUrl()}${path.replace(/^\/+/, '')}`
}
