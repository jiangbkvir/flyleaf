import type { MouseEvent } from 'react'

export const NAVIGATE_EVENT = 'flyleaf:navigate'

export function openExternalUrl(url: string, openInNewTab: boolean) {
  if (typeof document === 'undefined') return

  const anchor = document.createElement('a')
  anchor.href = url
  anchor.target = openInNewTab ? '_blank' : '_self'
  anchor.rel = 'noopener noreferrer'
  anchor.click()
}

export function navigateTo(url: string) {
  if (typeof window === 'undefined') return
  const target = new URL(url, window.location.origin)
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
