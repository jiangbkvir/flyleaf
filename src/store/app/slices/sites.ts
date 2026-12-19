import { useCallback, type Dispatch, type SetStateAction } from 'react'
import { seedSitesForLocale } from '@/config/seed-sites'
import { currentLocale } from '@/lib/i18n/current'
import { applyLinkPatch, recordLinkVisitInSites } from '@/lib/model/bookmarks/frequent-links'
import { reindexCategories } from '@/lib/model/bookmarks/site-data'
import { createId } from '@/lib/utils'
import type {
  BookmarkCategory,
  BookmarkGroup,
  LinkItem,
  SiteData,
} from '@/types'
import type { LinkInput } from '../types'

function mapGroups(
  sites: SiteData,
  mapper: (group: BookmarkGroup, category: BookmarkCategory) => BookmarkGroup,
): SiteData {
  return {
    ...sites,
    categories: reindexCategories(
      sites.categories.map((category) => ({
        ...category,
        groups: category.groups.map((group) => mapper(group, category)),
      })),
    ),
  }
}

export function useSitesSlice(setSitesState: Dispatch<SetStateAction<SiteData>>) {
  const addCategory = useCallback((name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSitesState((current) => ({
      ...current,
      categories: reindexCategories([
        ...current.categories,
        {
          id: createId('cat'),
          name: trimmed,
          order: current.categories.length,
          visible: true,
          groups: [],
        },
      ]),
    }))
  }, [setSitesState])

  const renameCategory = useCallback((id: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSitesState((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === id ? { ...category, name: trimmed } : category,
      ),
    }))
  }, [setSitesState])

  const deleteCategory = useCallback((id: string) => {
    setSitesState((current) => ({
      ...current,
      categories: reindexCategories(
        current.categories.filter((category) => category.id !== id),
      ),
    }))
  }, [setSitesState])

  const toggleCategory = useCallback((id: string) => {
    setSitesState((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === id ? { ...category, visible: !category.visible } : category,
      ),
    }))
  }, [setSitesState])

  const moveCategory = useCallback((id: string, toIndex: number) => {
    setSitesState((current) => {
      const index = current.categories.findIndex((category) => category.id === id)
      if (index < 0) return current
      const next = [...current.categories]
      const [moved] = next.splice(index, 1)
      next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, moved)
      return { ...current, categories: reindexCategories(next) }
    })
  }, [setSitesState])

  const restoreDefaultCategories = useCallback(() => {
    setSitesState((current) => {
      const seedSites = seedSitesForLocale(currentLocale())
      const existing = new Set(current.categories.map((category) => category.id))
      const missing = seedSites.categories.filter((category) => !existing.has(category.id))
      if (missing.length === 0) return current
      return {
        ...current,
        categories: reindexCategories([...current.categories, ...missing]),
      }
    })
  }, [setSitesState])

  const addGroup = useCallback((categoryId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSitesState((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              groups: [
                ...category.groups,
                {
                  id: createId('grp'),
                  name: trimmed,
                  order: category.groups.length,
                  visible: true,
                  links: [],
                },
              ],
            }
          : category,
      ),
    }))
  }, [setSitesState])

  const renameGroup = useCallback((groupId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSitesState((current) =>
      mapGroups(current, (group) => (group.id === groupId ? { ...group, name: trimmed } : group)),
    )
  }, [setSitesState])

  const deleteGroup = useCallback((groupId: string) => {
    setSitesState((current) => ({
      ...current,
      categories: reindexCategories(
        current.categories.map((category) => ({
          ...category,
          groups: category.groups.filter((group) => group.id !== groupId),
        })),
      ),
    }))
  }, [setSitesState])

  const toggleGroup = useCallback((groupId: string) => {
    setSitesState((current) =>
      mapGroups(current, (group) =>
        group.id === groupId ? { ...group, visible: !group.visible } : group,
      ),
    )
  }, [setSitesState])

  const moveGroup = useCallback((groupId: string, toCategoryId: string, toIndex: number) => {
    setSitesState((current) => {
      let moving: BookmarkGroup | null = null
      const stripped = current.categories.map((category) => {
        const found = category.groups.find((group) => group.id === groupId)
        if (found) moving = found
        return {
          ...category,
          groups: category.groups.filter((group) => group.id !== groupId),
        }
      })
      if (!moving) return current
      const target = stripped.find((category) => category.id === toCategoryId)
      if (!target) return current
      target.groups.splice(Math.max(0, Math.min(toIndex, target.groups.length)), 0, moving)
      return { ...current, categories: reindexCategories(stripped) }
    })
  }, [setSitesState])

  const addLink = useCallback((groupId: string, input: LinkInput) => {
    const title = input.title.trim()
    const url = input.url.trim()
    if (!title || !url) return
    setSitesState((current) =>
      mapGroups(current, (group) =>
        group.id === groupId
          ? {
              ...group,
              links: [
                ...group.links,
                {
                  id: createId('link'),
                  title,
                  url,
                  icon: input.icon?.trim() || undefined,
                  description: input.description?.trim() || undefined,
                  order: group.links.length,
                  visible: true,
                },
              ],
            }
          : group,
      ),
    )
  }, [setSitesState])

  const updateLink = useCallback((linkId: string, patch: Partial<LinkInput>) => {
    setSitesState((current) =>
      mapGroups(current, (group) => ({
        ...group,
        links: group.links.map((link) =>
          link.id === linkId ? applyLinkPatch(link, patch) : link,
        ),
      })),
    )
  }, [setSitesState])

  const recordLinkVisit = useCallback((link: Pick<LinkItem, 'id' | 'url'>) => {
    const visitedAt = Date.now()
    setSitesState((current) => recordLinkVisitInSites(current, link, visitedAt))
  }, [setSitesState])

  const deleteLink = useCallback((linkId: string) => {
    setSitesState((current) =>
      mapGroups(current, (group) => ({
        ...group,
        links: group.links.filter((link) => link.id !== linkId),
      })),
    )
  }, [setSitesState])

  const toggleLink = useCallback((linkId: string) => {
    setSitesState((current) =>
      mapGroups(current, (group) => ({
        ...group,
        links: group.links.map((link) =>
          link.id === linkId ? { ...link, visible: !link.visible } : link,
        ),
      })),
    )
  }, [setSitesState])

  const moveLink = useCallback((linkId: string, toGroupId: string, toIndex: number) => {
    setSitesState((current) => {
      let moving: LinkItem | null = null
      const stripped = current.categories.map((category) => ({
        ...category,
        groups: category.groups.map((group) => {
          const found = group.links.find((link) => link.id === linkId)
          if (found) moving = found
          return {
            ...group,
            links: group.links.filter((link) => link.id !== linkId),
          }
        }),
      }))
      if (!moving) return current
      for (const category of stripped) {
        const target = category.groups.find((group) => group.id === toGroupId)
        if (target) {
          target.links.splice(Math.max(0, Math.min(toIndex, target.links.length)), 0, moving)
          break
        }
      }
      return { ...current, categories: reindexCategories(stripped) }
    })
  }, [setSitesState])

  return {
    addCategory,
    renameCategory,
    deleteCategory,
    toggleCategory,
    moveCategory,
    restoreDefaultCategories,
    addGroup,
    renameGroup,
    deleteGroup,
    toggleGroup,
    moveGroup,
    addLink,
    updateLink,
    recordLinkVisit,
    deleteLink,
    toggleLink,
    moveLink,
  }
}
