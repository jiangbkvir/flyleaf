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
    data.sites.categories.every(isSafeCategory) &&
    Array.isArray(data.engines) &&
    data.engines.every((engine) => isRecord(engine) && isHttpUrl(engine.urlTemplate)) &&
    isBoardData(data.board) &&
    isToolsData(data.tools)
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isSafeCategory(value: unknown) {
  return (
    isRecord(value) &&
    Array.isArray(value.groups) &&
    value.groups.every((group) => (
      isRecord(group) &&
      Array.isArray(group.links) &&
      group.links.every((link) => isRecord(link) && isHttpUrl(link.url))
    ))
  )
}

function isBoardData(value: unknown) {
  if (value === undefined) return true
  if (!value || typeof value !== 'object') return false
  const board = value as { schemaVersion?: unknown; memos?: unknown; todos?: unknown }
  return (
    board.schemaVersion === 1 &&
    Array.isArray(board.memos) &&
    Array.isArray(board.todos) &&
    board.memos.every((memo) => {
      const item = memo as { id?: unknown; content?: unknown }
      return typeof item?.id === 'string' && typeof item?.content === 'string'
    }) &&
    board.todos.every((todo) => {
      const item = todo as { id?: unknown; text?: unknown; done?: unknown }
      return (
        typeof item?.id === 'string' &&
        typeof item?.text === 'string' &&
        typeof item?.done === 'boolean'
      )
    })
  )
}

function isToolsData(value: unknown) {
  if (value === undefined) return true
  if (!value || typeof value !== 'object') return false
  const tools = value as {
    schemaVersion?: unknown
    pages?: unknown
    activePageId?: unknown
    cards?: unknown
  }
  if (
    tools.schemaVersion !== 1 ||
    !Array.isArray(tools.pages) ||
    typeof tools.activePageId !== 'string' ||
    !tools.cards ||
    typeof tools.cards !== 'object' ||
    Array.isArray(tools.cards)
  ) {
    return false
  }
  const pagesValid = tools.pages.every((page) => {
    if (!page || typeof page !== 'object') return false
    const record = page as {
      id?: unknown
      layout?: unknown
      hidden?: unknown
    }
    return (
      typeof record.id === 'string' &&
      Array.isArray(record.layout) &&
      record.layout.every((item) => {
        if (!item || typeof item !== 'object') return false
        const entry = item as Record<string, unknown>
        return (
          typeof entry.i === 'string' &&
          Number.isFinite(entry.x) &&
          Number.isFinite(entry.y) &&
          Number.isFinite(entry.w) &&
          Number.isFinite(entry.h)
        )
      }) &&
      Array.isArray(record.hidden) &&
      record.hidden.every((id) => typeof id === 'string')
    )
  })
  if (!pagesValid) return false
  return Object.values(tools.cards as Record<string, unknown>).every((card) => {
    if (!card || typeof card !== 'object') return false
    const record = card as { type?: unknown; data?: unknown }
    return (
      typeof record.type === 'string' &&
      Boolean(record.data) &&
      typeof record.data === 'object' &&
      !Array.isArray(record.data)
    )
  })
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
            .map((link) => ({
              id: link.id,
              title: link.title,
              url: link.url,
              icon: isSafeIconUrl(link.icon) ? link.icon : undefined,
              description: link.description,
              order: link.order,
              visible: link.visible,
            })),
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

  const tools = data.tools
    ? {
        schemaVersion: 1 as const,
        pages: data.tools.pages.map((page) => ({
          id: page.id,
          title: page.title,
          layout: page.layout.map((item) => ({ ...item })),
          hidden: [] as string[],
        })),
        activePageId: data.tools.activePageId,
        cards: {},
      }
    : undefined

  return {
    settings: {
      ...data.settings,
      layout: {
        ...data.settings.layout,
        showFrequent: false,
      },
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
    tools,
  }
}

export function makeDefaultSlug(userId: string) {
  return `user-${userId.replace(/^usr_/, '').slice(0, 8).toLowerCase()}`
}
