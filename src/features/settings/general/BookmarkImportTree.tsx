import { useEffect, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { ChevronRight } from 'lucide-react'
import {
  applyBookmarkSelection,
  bookmarkSelectionState,
  categoryBookmarkLinkIds,
  groupBookmarkLinkIds,
} from '@/lib/model/bookmarks/bookmark-import-selection'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { BookmarkCategory } from '@/types'

interface BookmarkImportTreeProps {
  categories: BookmarkCategory[]
  selectedIds: ReadonlySet<string>
  onSelectionChange: (next: Set<string>) => void
}

function TriStateCheckbox({
  checked,
  indeterminate,
  label,
  onChange,
}: {
  checked: boolean
  indeterminate: boolean
  label: string
  onChange: (checked: boolean) => void
}) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      aria-label={label}
      onChange={(event) => onChange(event.target.checked)}
      className="size-3.5 shrink-0 cursor-pointer"
    />
  )
}

function ExpandButton({
  expanded,
  label,
  onClick,
}: {
  expanded: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      className="flex size-5 shrink-0 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-tile hover:text-fg"
    >
      <ChevronRight
        className={cn(
          'size-3.5 transition-transform duration-150',
          expanded && 'rotate-90',
        )}
      />
    </button>
  )
}

export function BookmarkImportTree({
  categories,
  selectedIds,
  onSelectionChange,
}: BookmarkImportTreeProps) {
  const { t } = useI18n()
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    () => new Set(),
  )
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set(),
  )

  useEffect(() => {
    setCollapsedCategories(new Set())
    setCollapsedGroups(new Set())
  }, [categories])

  function toggleKey(
    setter: Dispatch<SetStateAction<Set<string>>>,
    key: string,
  ) {
    setter((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="mt-3 max-h-[44vh] space-y-2 overflow-y-auto pr-1">
      {categories.map((category) => {
        const linkIds = categoryBookmarkLinkIds(category)
        const state = bookmarkSelectionState(linkIds, selectedIds)
        const collapsed = collapsedCategories.has(category.id)

        return (
          <section key={category.id} className="rounded-xl bg-tile/60 p-2">
            <div className="flex items-center gap-1.5">
              <ExpandButton
                expanded={!collapsed}
                label={
                  collapsed
                    ? t('settingsData.expandFolder')
                    : t('settingsData.collapseFolder')
                }
                onClick={() => toggleKey(setCollapsedCategories, category.id)}
              />
              <TriStateCheckbox
                checked={state.checked}
                indeterminate={state.indeterminate}
                label={t('settingsData.selectCategory', {
                  name: category.name,
                })}
                onChange={(checked) =>
                  onSelectionChange(
                    applyBookmarkSelection(selectedIds, linkIds, checked),
                  )
                }
              />
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-fg">
                {category.name}
              </span>
              <span className="shrink-0 text-[10px] text-fg-subtle">
                {t('settingsData.groupSummary', {
                  groups: category.groups.length,
                  links: linkIds.length,
                })}
              </span>
            </div>

            {!collapsed ? (
              <div className="mt-2 space-y-2 pl-4">
                {category.groups.map((group) => {
                  const groupIds = groupBookmarkLinkIds(group)
                  const groupState = bookmarkSelectionState(
                    groupIds,
                    selectedIds,
                  )
                  const groupKey = `${category.id}:${group.id}`
                  const groupCollapsed = collapsedGroups.has(groupKey)

                  return (
                    <div
                      key={groupKey}
                      className="rounded-lg bg-tile/70 px-2 py-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <ExpandButton
                          expanded={!groupCollapsed}
                          label={
                            groupCollapsed
                              ? t('settingsData.expandFolder')
                              : t('settingsData.collapseFolder')
                          }
                          onClick={() =>
                            toggleKey(setCollapsedGroups, groupKey)
                          }
                        />
                        <TriStateCheckbox
                          checked={groupState.checked}
                          indeterminate={groupState.indeterminate}
                          label={t('settingsData.selectGroup', {
                            name: group.name,
                          })}
                          onChange={(checked) =>
                            onSelectionChange(
                              applyBookmarkSelection(
                                selectedIds,
                                groupIds,
                                checked,
                              ),
                            )
                          }
                        />
                        <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium text-fg-muted">
                          {group.name}
                        </span>
                        <span className="shrink-0 text-[10px] text-fg-subtle">
                          {group.links.length}
                        </span>
                      </div>

                      {!groupCollapsed ? (
                        <ul className="mt-1.5 space-y-1 pl-4">
                          {group.links.map((link) => (
                            <li
                              key={link.id}
                              className="flex items-center gap-2 py-0.5"
                            >
                              <TriStateCheckbox
                                checked={selectedIds.has(link.id)}
                                indeterminate={false}
                                label={t('settingsData.selectBookmark', {
                                  name: link.title,
                                })}
                                onChange={(checked) =>
                                  onSelectionChange(
                                    applyBookmarkSelection(
                                      selectedIds,
                                      [link.id],
                                      checked,
                                    ),
                                  )
                                }
                              />
                              <span
                                className="min-w-0 flex-1 truncate text-[11px] text-fg-muted"
                                title={link.url}
                              >
                                {link.title}
                              </span>
                              <span className="hidden max-w-[45%] shrink-0 truncate text-[10px] text-fg-subtle sm:block">
                                {link.url}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ) : null}
          </section>
        )
      })}
    </div>
  )
}
