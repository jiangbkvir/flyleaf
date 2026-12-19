import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { LinkFormDialog } from '@/components/LinkFormDialog'
import { useApp } from '@/store/app-store'
import type { LinkItem } from '@/types'
import {
  FREQUENT_CATEGORY_ID,
  buildFrequentLinks,
} from '@/lib/model/bookmarks/frequent-links'
import { cn } from '@/lib/utils'
import { LinkCard } from './LinkCard'
import { useI18n } from '@/lib/i18n'
import {
  siteCategoryLabel,
  siteLinkTitle,
} from '@/lib/model/bookmarks/site-display'

export function SiteNav({
  className,
  dense = false,
  readOnly = false,
}: {
  className?: string
  dense?: boolean
  readOnly?: boolean
}) {
  const {
    visibleCategories,
    sites,
    settings,
    updateLink,
    recordLinkVisit,
    deleteLink,
    toggleLink,
    moveLink,
    addLink,
  } = useApp()
  const { t } = useI18n()
  const showFrequent = settings.layout.showFrequent !== false
  const frequentLinks = useMemo(() => buildFrequentLinks(visibleCategories), [visibleCategories])
  const defaultTabId =
    showFrequent && frequentLinks.length > 0
      ? FREQUENT_CATEGORY_ID
      : visibleCategories[0]?.id ?? ''
  const [activeId, setActiveId] = useState<string>(defaultTabId)
  const [editing, setEditing] = useState<LinkItem | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [deleting, setDeleting] = useState<LinkItem | null>(null)
  const tabBarRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [scrollbar, setScrollbar] = useState({
    visible: false,
    top: 0,
    height: 0,
  })

  useEffect(() => {
    const available = new Set(visibleCategories.map((category) => category.id))
    if (showFrequent) available.add(FREQUENT_CATEGORY_ID)
    if (!activeId || !available.has(activeId)) {
      setActiveId(defaultTabId)
    }
  }, [activeId, defaultTabId, showFrequent, visibleCategories])

  useEffect(() => {
    const bar = tabBarRef.current
    const active = bar?.querySelector<HTMLElement>('[data-active="true"]')
    if (!bar || !active) return
    const barRect = bar.getBoundingClientRect()
    const activeRect = active.getBoundingClientRect()
    bar.scrollBy({
      left: activeRect.left - barRect.left - (bar.clientWidth - activeRect.width) / 2,
      behavior: 'smooth',
    })
  }, [activeId])

  const isFrequent = activeId === FREQUENT_CATEGORY_ID
  const activeCategory = visibleCategories.find((category) => category.id === activeId)
  const links = useMemo(
    () =>
      isFrequent
        ? frequentLinks.map((item) => item.link)
        : activeCategory?.groups.flatMap((group) => group.links) ?? [],
    [activeCategory, frequentLinks, isFrequent],
  )

  const syncScrollbar = useCallback(() => {
    const element = listRef.current
    if (!element) return
    const maxScroll = element.scrollHeight - element.clientHeight
    if (maxScroll <= 1) {
      setScrollbar({ visible: false, top: 0, height: 0 })
      return
    }
    const track = Math.max(element.clientHeight - 8, 0)
    const height = Math.min(
      Math.max((element.clientHeight / element.scrollHeight) * track, 28),
      track,
    )
    setScrollbar({
      visible: true,
      top: (element.scrollTop / maxScroll) * Math.max(track - height, 0),
      height,
    })
  }, [])

  useEffect(() => {
    if (!dense) return
    syncScrollbar()
    const frame = requestAnimationFrame(syncScrollbar)
    const element = listRef.current
    if (!element) return () => cancelAnimationFrame(frame)
    const observer = new ResizeObserver(syncScrollbar)
    observer.observe(element)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [dense, activeId, links.length, syncScrollbar])

  const addButton = readOnly || isFrequent ? null : (
    <div className={cn('flex shrink-0 justify-center', dense ? 'mt-1 mb-2' : 'mt-10')}>
      <button
        type="button"
        onClick={() => {
          setEditing(null)
          setEditOpen(true)
        }}
        className="group flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-fg-subtle transition-colors duration-200 hover:bg-tile hover:text-fg"
      >
        <Plus className="size-3.5 transition-transform duration-300 group-hover:rotate-90 group-hover:scale-110" />
        {t('bookmarks.quickAdd')}
      </button>
    </div>
  )

  if (visibleCategories.length === 0) {
    return (
      <section
        id="bookmarks"
        className={cn(
          'mx-auto w-full max-w-6xl px-5',
          dense ? 'pb-2' : 'pb-24',
          className,
        )}
      >
        <div className="glass-panel rounded-3xl px-6 py-12 text-center">
          <p className="text-sm text-fg-muted">
            {readOnly ? t('bookmarks.publicEmptyTitle') : t('bookmarks.privateEmptyTitle')}
          </p>
          <p className="mt-1 text-xs text-fg-subtle">
            {readOnly
              ? t('bookmarks.publicEmptyDescription')
              : t('bookmarks.privateEmptyDescription')}
          </p>
        </div>
      </section>
    )
  }

  return (
    <section
      id="bookmarks"
      className={cn(
        'mx-auto w-full max-w-6xl px-4 md:px-6',
        dense ? 'flex min-h-0 flex-1 flex-col pb-1' : 'pb-28',
        className,
      )}
    >
      <div
        className={cn(
          'animate-enter flex justify-center',
          dense
            ? 'mb-4 shrink-0 md:mb-5 [@media(min-height:900px)]:mb-6'
            : 'mb-7 md:mb-9',
        )}
        style={{ animationDelay: '210ms' }}
      >
        <div
          ref={tabBarRef}
          className="no-scrollbar glass-tile flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1.5"
        >
          {showFrequent ? (
            <button
              key={FREQUENT_CATEGORY_ID}
              type="button"
              data-active={isFrequent}
              onClick={() => setActiveId(FREQUENT_CATEGORY_ID)}
              className={cn(
                'relative shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-[background-color,color,box-shadow,transform] duration-300 active:scale-95 md:px-5 md:text-sm',
                isFrequent
                  ? 'accent-solid accent-glow'
                  : 'text-fg-muted hover:bg-tile hover:text-fg',
              )}
            >
              {t('bookmarks.frequent')}
            </button>
          ) : null}
          {visibleCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              data-active={activeId === category.id}
              onClick={() => setActiveId(category.id)}
              className={cn(
                'relative shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-[background-color,color,box-shadow,transform] duration-300 active:scale-95 md:px-5 md:text-sm',
                activeId === category.id
                  ? 'accent-solid accent-glow'
                  : 'text-fg-muted hover:bg-tile hover:text-fg',
              )}
            >
              {siteCategoryLabel(t, category)}
            </button>
          ))}
        </div>
      </div>

      <div
        key={activeCategory?.id}
        className={cn('animate-fade-rise', dense ? 'relative min-h-0 flex-1' : 'space-y-7 md:space-y-8')}
      >
        <div
          ref={dense ? listRef : undefined}
          onScroll={dense ? syncScrollbar : undefined}
          className={cn(
            dense
              ? 'no-scrollbar h-full min-h-0 overflow-y-auto overscroll-contain pb-2 pr-2'
              : 'contents',
          )}
        >
          <div
            className={cn(
              'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6',
              dense ? 'gap-2.5 md:gap-3 [@media(min-height:900px)]:gap-3.5' : 'gap-2',
            )}
          >
            {links.map((link, linkIndex) => (
              <LinkCard
                key={link.id}
                link={link}
                dense={dense}
                readOnly={readOnly}
                showManage={!isFrequent}
                className="animate-stagger-item"
                style={{ animationDelay: `${Math.min(linkIndex * 24, 300)}ms` }}
                onVisit={readOnly ? undefined : (item) => recordLinkVisit(item)}
                onEdit={(item) => {
                  setEditing(item)
                  setEditOpen(true)
                }}
                onDelete={(item) => setDeleting(item)}
                onHide={(item) => toggleLink(item.id)}
              />
            ))}
          </div>
          {links.length === 0 ? (
            <div className="flex h-[52px] items-center justify-center rounded-[15px] border border-dashed border-[var(--line)] text-xs text-fg-subtle">
              {isFrequent
                ? t('bookmarks.frequentEmpty')
                : t('bookmarks.categoryEmpty')}
            </div>
          ) : null}
          {dense ? addButton : null}
        </div>
        {dense && scrollbar.visible ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-1 right-0 w-1.5 rounded-full bg-[color-mix(in_srgb,var(--fg)_8%,transparent)]"
          >
            <div
              className="absolute inset-x-0 rounded-full bg-[color-mix(in_srgb,var(--fg)_34%,transparent)] transition-[background-color] duration-200"
              style={{ height: scrollbar.height, transform: `translateY(${scrollbar.top}px)` }}
            />
          </div>
        ) : null}
      </div>

      {dense ? null : addButton}

      {readOnly ? null : (
      <>
      <LinkFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={editing ?? undefined}
        mode={editing ? 'edit' : 'add'}
        defaultGroupId={
          editing
            ? sites.categories
                .flatMap((category) => category.groups)
                .find((group) => group.links.some((link) => link.id === editing.id))?.id
            : activeCategory?.groups[0]?.id
        }
        onSubmit={(data, groupId) => {
          if (editing) {
            updateLink(editing.id, data)
            const currentGroup = sites.categories
              .flatMap((category) => category.groups)
              .find((group) => group.links.some((link) => link.id === editing.id))
            if (currentGroup && currentGroup.id !== groupId) {
              const target = sites.categories
                .flatMap((category) => category.groups)
                .find((group) => group.id === groupId)
              moveLink(editing.id, groupId, target?.links.length ?? 0)
            }
          } else if (groupId) {
            addLink(groupId, data)
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title={t('bookmarks.deleteTitle', {
          title: deleting ? siteLinkTitle(t, deleting) : '',
        })}
        description={t('bookmarks.deleteDescription')}
        onConfirm={() => {
          if (deleting) deleteLink(deleting.id)
          setDeleting(null)
        }}
      />
      </>
      )}
    </section>
  )
}
