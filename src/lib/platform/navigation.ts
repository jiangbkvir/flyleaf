import type { MouseEvent } from 'react'
import { isHttpUrl } from '../../../shared/http-url'
import { IS_EXTENSION_BUILD, publicAsset } from './runtime'

export const NAVIGATE_EVENT = 'flyleaf:navigate'

function normalizeRoute(route: string) {
  const value = route.trim()
  if (!value || value === '/') return '/'
  const path = value.startsWith('/') ? value : `/${value}`
  return path.replace(/\/+$/, '')
}

export function routeFromLocation(
  location: Pick<Location, 'pathname' | 'hash'>,
  extensionBuild: boolean,
) {
  if (!extensionBuild) return normalizeRoute(location.pathname)

  const hashRoute = location.hash.startsWith('#/') ? location.hash.slice(1) : ''
  if (hashRoute) return normalizeRoute(hashRoute)
  if (
    location.pathname === '/' ||
    location.pathname === '/index.html' ||
    location.pathname.endsWith('/index.html')
  ) {
    return '/'
  }
  return normalizeRoute(location.pathname)
}

export function extensionHref(route: string) {
  return `#${normalizeRoute(route)}`
}

export function extensionRouteUrl(currentHref: string, route: string) {
  const url = new URL(currentHref)
  url.pathname = '/index.html'
  url.search = ''
  url.hash = normalizeRoute(route)
  return url.toString()
}

export function currentAppPath() {
  if (typeof window === 'undefined') return '/'
  return routeFromLocation(window.location, IS_EXTENSION_BUILD)
}

export function appHref(route: string) {
  return IS_EXTENSION_BUILD ? extensionHref(route) : publicAsset(normalizeRoute(route))
}

export function openExternalUrl(url: string, openInNewTab: boolean) {
  if (typeof document === 'undefined' || !isHttpUrl(url)) return

  const anchor = document.createElement('a')
  anchor.href = url
  anchor.target = openInNewTab ? '_blank' : '_self'
  anchor.rel = 'noopener noreferrer'
  anchor.click()
}

export function navigateTo(url: string) {
  if (typeof window === 'undefined') return
  let target: URL
  try {
    target = new URL(url, window.location.href)
  } catch {
    return
  }
  if (
    target.origin !== window.location.origin ||
    target.protocol !== window.location.protocol ||
    target.username ||
    target.password
  ) {
    return
  }

  if (IS_EXTENSION_BUILD) {
    const route = routeFromLocation(target, true)
    if (route === currentAppPath()) return
    window.history.pushState({}, '', extensionRouteUrl(window.location.href, route))
    window.dispatchEvent(new Event(NAVIGATE_EVENT))
    return
  }

  if (
    target.pathname === window.location.pathname &&
    target.search === window.location.search
  ) {
    return
  }
  window.history.pushState({}, '', target.href)
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}

export function handleInternalLink(
  event: MouseEvent<HTMLAnchorElement>,
  href: string,
) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }
  event.preventDefault()
  navigateTo(href)
}
