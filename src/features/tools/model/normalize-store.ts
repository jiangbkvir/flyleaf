import {
  AUTO_ADD_WIDGET_IDS,
  DEFAULT_WIDGET_SIZES,
  WIDGET_IDS,
  normalizeWidgetConfig,
} from '@/widgets/registry'
import type { ToolLayoutItem, ToolsData } from '@/types'
import { buildInitialLayout } from '@/lib/model/tools/layout'
import { createDefaultToolCards, createDefaultToolPages } from './default-pages'

const ALL_IDS = WIDGET_IDS
const AUTO_ADD_IDS = AUTO_ADD_WIDGET_IDS
const DEFAULT_SIZES = DEFAULT_WIDGET_SIZES

function sameLayout(a: ToolLayoutItem[], b: ToolLayoutItem[]) {
  if (a.length !== b.length) return false
  return a.every((item, index) => {
    const other = b[index]
    const childrenA = item.children ?? []
    const childrenB = other.children ?? []
    return (
      item.i === other.i &&
      item.x === other.x &&
      item.y === other.y &&
      item.w === other.w &&
      item.h === other.h &&
      item.activeId === other.activeId &&
      childrenA.length === childrenB.length &&
      childrenA.every((child, childIndex) => child === childrenB[childIndex])
    )
  })
}

export function normalizeStore(data: ToolsData): { data: ToolsData; changed: boolean } {
  if (data.pages.length === 0) {
    return {
      changed: true,
      data: {
        schemaVersion: 1,
        activePageId: 'page-1',
        cards: { ...createDefaultToolCards(), ...data.cards },
        pages: createDefaultToolPages(),
      },
    }
  }

  let changed = false
  const pages = data.pages.map((page) => {
    const title = page.title?.trim() || undefined
    const hidden = page.hidden.filter((id) => ALL_IDS.includes(id))
    const layout = buildInitialLayout(
      ALL_IDS,
      DEFAULT_SIZES,
      page.layout,
      hidden,
      AUTO_ADD_IDS,
    )
    if (
      title !== page.title ||
      hidden.length !== page.hidden.length ||
      !sameLayout(layout, page.layout)
    ) {
      changed = true
    }
    return { ...page, title, hidden, layout }
  })

  const activePageId = pages.some((page) => page.id === data.activePageId)
    ? data.activePageId
    : pages[0].id
  if (activePageId !== data.activePageId) changed = true

  const cards = Object.fromEntries(
    Object.entries(data.cards).map(([instanceId, config]) => [
      instanceId,
      normalizeWidgetConfig(config),
    ]),
  )
  if (
    Object.keys(cards).some(
      (instanceId) =>
        JSON.stringify(cards[instanceId]) !== JSON.stringify(data.cards[instanceId]),
    )
  ) {
    changed = true
  }

  return {
    changed,
    data: changed ? { ...data, pages, activePageId, cards } : data,
  }
}
