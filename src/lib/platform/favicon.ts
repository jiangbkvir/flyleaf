import { DEFAULT_FAVICON_HREF } from '@/types'

export function defaultFaviconHref() {
  const base = import.meta.env.BASE_URL ?? '/'
  const normalized = base.endsWith('/') ? base : `${base}/`
  return `${normalized}${DEFAULT_FAVICON_HREF}`
}

export function upsertFaviconLink(url: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.type = url.startsWith('data:image/png') ? 'image/png' : 'image/svg+xml'
  link.href = url
  return link
}

export function restoreDefaultFavicon() {
  return upsertFaviconLink(defaultFaviconHref())
}
