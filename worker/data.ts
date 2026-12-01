import type { ProfilePayload } from './types'
import { isHttpUrl, isSafeIconUrl } from './sanitize'

export const RESERVED_SLUGS = new Set([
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

export function isValidSlug(value: string) {
  return (
    value.length >= 3 &&
    value.length <= 24 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])$/.test(value) &&
    !RESERVED_SLUGS.has(value)
  )
}

export function isValidEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
}

export function isProfilePayload(value: unknown): value is ProfilePayload {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<ProfilePayload>
  return (
    Boolean(data.settings) &&
    data.settings?.schemaVersion === 1 &&
    Boolean(data.sites) &&
    data.sites?.schemaVersion === 1 &&
    Array.isArray(data.sites?.categories) &&
    Array.isArray(data.engines)
  )
}

function stripCustomWallpaper<
  T extends { kind?: string; url?: string; poster?: string },
>(wallpaper: T) {
  if (!wallpaper.kind?.startsWith('custom')) return wallpaper
  const next = { ...wallpaper }
  delete next.url
  delete next.poster
  return next
}

export function filterPublicData(data: ProfilePayload): ProfilePayload {
  const categories = (data.sites?.categories ?? [])
    .filter((category) => category.visible)
    .map((category) => ({
      ...category,
      groups: category.groups
        .filter((group) => group.visible)
        .map((group) => ({
          ...group,
          links: group.links
            .filter((link) => link.visible && isHttpUrl(link.url))
            .map((link) =>
              isSafeIconUrl(link.icon)
                ? link
                : { ...link, icon: undefined },
            ),
        }))
        .filter((group) => group.links.length > 0),
    }))
    .filter((category) => category.groups.length > 0)

  const activeEngineId = data.settings?.search?.engineId
  const engines = (data.engines ?? []).filter(
    (engine) =>
      (engine.enabled || engine.id === activeEngineId) &&
      isHttpUrl(engine.urlTemplate),
  )

  return {
    settings: {
      ...data.settings,
      appearance: {
        ...data.settings.appearance,
        wallpaper: stripCustomWallpaper(data.settings.appearance.wallpaper),
        favorites: [],
      },
    },
    sites: {
      schemaVersion: 1,
      categories,
    },
    engines,
  }
}

export function makeDefaultSlug(userId: string) {
  return `user-${userId.replace(/^usr_/, '').slice(0, 8).toLowerCase()}`
}
