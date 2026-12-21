import type { BookmarkCategory, BookmarkGroup } from '@/types'

export interface BookmarkSelectionState {
  checked: boolean
  indeterminate: boolean
}

export function groupBookmarkLinkIds(group: BookmarkGroup): string[] {
  return group.links.map((link) => link.id)
}

export function categoryBookmarkLinkIds(
  category: BookmarkCategory,
): string[] {
  return category.groups.flatMap(groupBookmarkLinkIds)
}

export function allBookmarkImportLinkIds(
  categories: BookmarkCategory[],
): Set<string> {
  return new Set(categories.flatMap(categoryBookmarkLinkIds))
}

export function bookmarkSelectionState(
  linkIds: readonly string[],
  selectedIds: ReadonlySet<string>,
): BookmarkSelectionState {
  let selected = 0
  linkIds.forEach((id) => {
    if (selectedIds.has(id)) selected += 1
  })
  return {
    checked: linkIds.length > 0 && selected === linkIds.length,
    indeterminate: selected > 0 && selected < linkIds.length,
  }
}

export function countSelectedBookmarkLinks(
  categories: BookmarkCategory[],
  selectedIds: ReadonlySet<string>,
): number {
  let selected = 0
  categories.forEach((category) => {
    categoryBookmarkLinkIds(category).forEach((id) => {
      if (selectedIds.has(id)) selected += 1
    })
  })
  return selected
}

export function applyBookmarkSelection(
  current: ReadonlySet<string>,
  linkIds: readonly string[],
  checked: boolean,
): Set<string> {
  const next = new Set(current)
  linkIds.forEach((id) => {
    if (checked) next.add(id)
    else next.delete(id)
  })
  return next
}
