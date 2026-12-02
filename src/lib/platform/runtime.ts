const absoluteUrlPattern = /^(?:[a-z]+:)?\/\//i

function baseUrl() {
  const base = import.meta.env.BASE_URL || '/'
  return base.endsWith('/') ? base : `${base}/`
}

export const STATIC_MODE = import.meta.env.VITE_STATIC_MODE === 'true'

export function publicAsset(path: string) {
  if (!path || absoluteUrlPattern.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path
  }
  return `${baseUrl()}${path.replace(/^\/+/, '')}`
}
