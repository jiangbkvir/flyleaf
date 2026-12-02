import type { BookmarkCategory, LinkItem, SiteData } from '@/types'
import { normalizeUrl } from '@/lib/utils'

export const FREQUENT_CATEGORY_ID = '__frequent__'
export const FREQUENT_LINK_LIMIT = 12

export interface FrequentLink {
  key: string
  link: LinkItem
  visits: number
  lastVisitedAt: number
}

interface LinkPatch {
  title?: string
  url?: string
  icon?: string
  description?: string
}

export function canonicalLinkKey(url: string): string {
  const normalized = normalizeUrl(url)
  if (!normalized) return ''
  try {
    const parsed = new URL(normalized)
    parsed.hash = ''
    const path = parsed.pathname.replace(/\/+$/, '')
    return `${parsed.protocol}//${parsed.host.toLowerCase()}${path}${parsed.search}`
  } catch {
    return normalized.replace(/#.*$/, '').replace(/\/+$/, '')
  }
}

export function buildFrequentLinks(
  categories: BookmarkCategory[],
  limit = FREQUENT_LINK_LIMIT,
): FrequentLink[] {
  const grouped = new Map<
    string,
    { link: LinkItem; visits: number; lastVisitedAt: number; firstIndex: number }
  >()

  let index = 0
  for (const category of categories) {
    if (!category.visible) continue
    for (const group of category.groups) {
      if (!group.visible) continue
      for (const link of group.links) {
        if (!link.visible) continue
        const key = canonicalLinkKey(link.url)
        if (!key) {
          index += 1
          continue
        }
        const visits = Math.max(0, link.visits ?? 0)
        const lastVisitedAt = Math.max(0, link.lastVisitedAt ?? 0)
        const existing = grouped.get(key)
        if (existing) {
          existing.visits += visits
          existing.lastVisitedAt = Math.max(existing.lastVisitedAt, lastVisitedAt)
        } else {
          grouped.set(key, { link, visits, lastVisitedAt, firstIndex: index })
        }
        index += 1
      }
    }
  }

  return [...grouped.entries()]
    .map(([key, item]) => ({
      key,
      link: item.link,
      visits: item.visits,
      lastVisitedAt: item.lastVisitedAt,
      firstIndex: item.firstIndex,
    }))
    .filter((item) => item.visits > 0)
    .sort(
      (a, b) =>
        b.visits - a.visits ||
        b.lastVisitedAt - a.lastVisitedAt ||
        a.firstIndex - b.firstIndex,
    )
    .slice(0, Math.max(0, limit))
    .map(({ key, link, visits, lastVisitedAt }) => ({ key, link, visits, lastVisitedAt }))
}

export function applyLinkPatch(link: LinkItem, patch: LinkPatch): LinkItem {
  const title = patch.title?.trim() || link.title
  const url = patch.url?.trim() || link.url
  const urlChanged = canonicalLinkKey(url) !== canonicalLinkKey(link.url)
  return {
    ...link,
    ...patch,
    title,
    url,
    visits: urlChanged ? 0 : link.visits,
    lastVisitedAt: urlChanged ? undefined : link.lastVisitedAt,
  }
}

export function recordLinkVisitInSites(
  sites: SiteData,
  target: Pick<LinkItem, 'id' | 'url'>,
  visitedAt = Date.now(),
): SiteData {
  const key = canonicalLinkKey(target.url)
  if (!key) return sites

  let exists = false
  for (const category of sites.categories) {
    for (const group of category.groups) {
      for (const link of group.links) {
        if (link.id !== target.id || canonicalLinkKey(link.url) !== key) continue
        exists = true
      }
    }
  }
  if (!exists) return sites

  return {
    ...sites,
    categories: sites.categories.map((category) => ({
      ...category,
      groups: category.groups.map((group) => ({
        ...group,
        links: group.links.map((link) =>
          link.id === target.id && canonicalLinkKey(link.url) === key
            ? { ...link, visits: (link.visits ?? 0) + 1, lastVisitedAt: visitedAt }
            : link,
        ),
      })),
    })),
  }
}
