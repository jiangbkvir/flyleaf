import type { ProfilePayload, Settings } from '@/types'
import { collectFaviconMediaIds } from '@/lib/model/favicon/favicon-media'

const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'about',
  'help',
  'login',
  'logout',
  'register',
  'settings',
  'signup',
  'u',
  'user',
  'users',
  'www',
])

export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])$/

export function isValidSlug(value: string) {
  const slug = value.trim().toLowerCase()
  return (
    slug.length >= 3 &&
    slug.length <= 24 &&
    SLUG_PATTERN.test(slug) &&
    !RESERVED_SLUGS.has(slug)
  )
}

export function suggestedSlug(displayName: string) {
  const base = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
  return base.length >= 3 ? base : `page-${Math.random().toString(36).slice(2, 8)}`
}

export function publicProfileUrl(origin: string, slug: string) {
  return `${origin.replace(/\/+$/, '')}/u/${slug}`
}

export function customMediaIds(settings: Settings) {
  const ids = new Set<string>()
  const collect = (id: string) => {
    if (id.startsWith('custom:')) ids.add(id.slice('custom:'.length))
  }
  collect(settings.appearance.wallpaper.id)
  settings.appearance.favorites.forEach((item) => collect(item.id))
  const faviconId = collectFaviconMediaIds(settings)[0]
  if (faviconId) ids.add(faviconId)
  return [...ids]
}

export function stripTransientUrls(payload: ProfilePayload): ProfilePayload {
  const wallpaper = payload.settings.appearance.wallpaper
  const cleanWallpaper =
    wallpaper.kind.startsWith('custom') && wallpaper.url?.startsWith('blob:')
      ? { ...wallpaper, url: undefined, poster: undefined }
      : wallpaper
  const cleanSettings = {
    ...payload.settings,
    appearance: {
      ...payload.settings.appearance,
      wallpaper: cleanWallpaper,
      favorites: payload.settings.appearance.favorites.map((favorite) =>
        favorite.kind.startsWith('custom') && favorite.url?.startsWith('blob:')
          ? { ...favorite, url: undefined, poster: undefined }
          : favorite,
      ),
    },
  }
  return {
    ...payload,
    settings: cleanSettings,
  }
}
