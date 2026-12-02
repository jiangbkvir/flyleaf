import type { BookmarkCategory, SiteData } from '@/types'

const REMOVED_GROUP_NAMES = new Set(['视频'])

export function reindexCategories(categories: BookmarkCategory[]): BookmarkCategory[] {
  return categories.map((category, categoryIndex) => ({
    ...category,
    order: categoryIndex,
    groups: category.groups.map((group, groupIndex) => ({
      ...group,
      order: groupIndex,
      links: group.links.map((link, linkIndex) => ({ ...link, order: linkIndex })),
    })),
  }))
}

export function reindexSiteData(sites: SiteData): SiteData {
  let removed = false
  const categories = sites.categories.map((category) => {
    const groups = category.groups.filter((group) => {
      if (category.name === '娱乐' && REMOVED_GROUP_NAMES.has(group.name)) {
        removed = true
        return false
      }
      return true
    })
    return { ...category, groups }
  })

  const next: SiteData = { ...sites, categories }
  if (!removed) return next
  return {
    ...next,
    categories: reindexCategories(categories),
  }
}
