import { useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import { useApp } from '@/store/app-store'
import type { ToolPageData, ToolsData } from '@/types'
import {
  cardTypeOf,
  clearPageCards,
  createGroupId,
  createInstanceId,
  createPageId,
  isGroupItem,
} from '@/lib/model/tools/layout'
import { WIDGET_IDS } from '@/widgets/registry'
import { normalizeStore } from '../model/normalize-store'
import { pageLabel } from '../model/labels'
import { useI18n } from '@/lib/i18n'

const ALL_IDS = WIDGET_IDS

export function useToolPages() {
  const { tools, setTools } = useApp()
  const i18n = useI18n()
  const normalized = useMemo(() => normalizeStore(tools), [tools])
  const store = normalized.data

  useEffect(() => {
    if (normalized.changed) setTools(normalized.data)
  }, [normalized, setTools])

  const activePage =
    store.pages.find((page) => page.id === store.activePageId) ?? store.pages[0]
  const activeIndex = store.pages.findIndex((page) => page.id === activePage.id)

  function commitStore(updater: (prev: ToolsData) => ToolsData) {
    setTools((prev) => {
      const current = normalizeStore(prev).data
      const next = updater(current)
      return next === current ? prev : next
    })
  }

  function updateActivePage(
    updater: (page: ToolPageData) => ToolPageData,
  ) {
    commitStore((prev) => ({
      ...prev,
      pages: prev.pages.map((page) =>
        page.id === prev.activePageId ? updater(page) : page,
      ),
    }))
  }

  function goToPage(pageId: string) {
    commitStore((prev) =>
      prev.activePageId === pageId ? prev : { ...prev, activePageId: pageId },
    )
  }

  function stepPage(offset: number) {
    commitStore((prev) => {
      const index = prev.pages.findIndex((page) => page.id === prev.activePageId)
      const count = prev.pages.length
      if (count === 0) return prev
      const target = prev.pages[(((index + offset) % count) + count) % count]
      return target ? { ...prev, activePageId: target.id } : prev
    })
  }

  function addBlankPage() {
    commitStore((prev) => {
      const id = createPageId(prev.pages.map((page) => page.id))
      return {
        ...prev,
        activePageId: id,
        pages: [...prev.pages, { id, layout: [], hidden: [...ALL_IDS] }],
      }
    })
  }

  function clearActivePage() {
    commitStore((prev) => clearPageCards(prev, prev.activePageId, ALL_IDS))
    toast.success(i18n.t('tools.cleared'))
  }

  function duplicatePage() {
    commitStore((prev) => {
      const source =
        prev.pages.find((page) => page.id === prev.activePageId) ?? prev.pages[0]
      if (!source) return prev
      const id = createPageId(prev.pages.map((page) => page.id))
      const sourceIndex = prev.pages.findIndex((page) => page.id === source.id)
      const usedIds = new Set(
        prev.pages.flatMap((page) =>
          page.layout.flatMap((item) =>
            isGroupItem(item) ? [item.i, ...item.children] : [item.i],
          ),
        ),
      )
      const cards = { ...prev.cards }
      const copyCard = (instanceId: string) => {
        const nextId = createInstanceId(cardTypeOf(instanceId), usedIds)
        usedIds.add(nextId)
        const config = prev.cards[instanceId]
        if (config) {
          cards[nextId] = {
            type: config.type,
            ...(config.name ? { name: config.name } : {}),
            data: JSON.parse(JSON.stringify(config.data)) as Record<string, unknown>,
          }
        }
        return nextId
      }
      const layout = source.layout.map((item) => {
        if (isGroupItem(item)) {
          const children = item.children.map(copyCard)
          const groupId = createGroupId(usedIds)
          usedIds.add(groupId)
          const groupConfig = prev.cards[item.i]
          if (groupConfig) {
            cards[groupId] = {
              type: groupConfig.type || 'group',
              ...(groupConfig.name ? { name: groupConfig.name } : {}),
              data: JSON.parse(JSON.stringify(groupConfig.data ?? {})) as Record<
                string,
                unknown
              >,
            }
          }
          const activeIdIndex = item.activeId ? item.children.indexOf(item.activeId) : 0
          return {
            ...item,
            i: groupId,
            children,
            activeId: children[Math.max(0, activeIdIndex)] ?? children[0],
          }
        }
        return { ...item, i: copyCard(item.i) }
      })
      return {
        ...prev,
        activePageId: id,
        pages: [
          ...prev.pages,
          {
            id,
            title: i18n.t('tools.copySuffix', {
              title: pageLabel(source, Math.max(0, sourceIndex), i18n),
            }),
            hidden: [...source.hidden],
            layout,
          },
        ],
        cards,
      }
    })
  }

  function deletePage(pageId: string) {
    commitStore((prev) => {
      if (prev.pages.length <= 1) return prev
      const index = prev.pages.findIndex((page) => page.id === pageId)
      const pages = prev.pages.filter((page) => page.id !== pageId)
      const removedPage = prev.pages.find((page) => page.id === pageId)
      const removedIds = new Set(
        (removedPage?.layout ?? []).flatMap((item) =>
          isGroupItem(item) ? [item.i, ...item.children] : [item.i],
        ),
      )
      const remainingIds = new Set(
        pages.flatMap((page) =>
          page.layout.flatMap((item) =>
            isGroupItem(item) ? [item.i, ...item.children] : [item.i],
          ),
        ),
      )
      const cards = { ...prev.cards }
      removedIds.forEach((instanceId) => {
        if (!remainingIds.has(instanceId)) delete cards[instanceId]
      })
      const activePageId =
        prev.activePageId === pageId
          ? pages[Math.min(Math.max(index, 0), pages.length - 1)].id
          : prev.activePageId
      return { ...prev, pages, activePageId, cards }
    })
  }

  function renameActivePage(title: string) {
    const nextTitle = title.trim() || undefined
    updateActivePage((page) => ({ ...page, title: nextTitle }))
  }

  useEffect(() => {
    if (store.pages.length <= 1) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      const target = event.target as HTMLElement | null
      if (
        target?.closest(
          'input, textarea, select, [contenteditable="true"], [role="menu"], [role="dialog"], [role="listbox"]',
        )
      ) {
        return
      }
      if (
        document.querySelector(
          '[role="menu"][data-state="open"], [role="dialog"][data-state="open"]',
        )
      ) {
        return
      }
      event.preventDefault()
      stepPage(event.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [store.pages.length])

  return {
    store,
    activePage,
    activeIndex,
    commitStore,
    updateActivePage,
    goToPage,
    stepPage,
    addBlankPage,
    clearActivePage,
    duplicatePage,
    deletePage,
    renameActivePage,
    pageLabel,
  }
}
