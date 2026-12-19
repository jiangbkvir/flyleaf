import type {
  ToolCardConfig,
  ToolLayoutItem,
  ToolPageData,
  ToolsData,
} from '@/types'
import {
  mergeKeyedList,
  mergeStringSets,
  pickChanged,
  pickRequired,
  sameValue,
} from './merge-utils'

function isToolsData(value: unknown): value is ToolsData {
  if (!value || typeof value !== 'object') return false
  const tools = value as Partial<ToolsData>
  return (
    tools.schemaVersion === 1 &&
    Array.isArray(tools.pages) &&
    typeof tools.activePageId === 'string' &&
    Boolean(tools.cards) &&
    typeof tools.cards === 'object'
  )
}

function mergeLayoutItem(
  base: ToolLayoutItem | undefined,
  current: ToolLayoutItem,
  incoming: ToolLayoutItem,
): ToolLayoutItem {
  const children = mergeStringSets(
    base?.children,
    current.children ?? [],
    incoming.children ?? [],
  )
  const activeId = pickChanged(
    base?.activeId,
    current.activeId,
    incoming.activeId,
  )
  return {
    i: current.i,
    x: pickRequired(base?.x, current.x, incoming.x),
    y: pickRequired(base?.y, current.y, incoming.y),
    w: pickRequired(base?.w, current.w, incoming.w),
    h: pickRequired(base?.h, current.h, incoming.h),
    ...(children.length > 0 ? { children } : {}),
    ...(activeId ? { activeId } : {}),
  }
}

function mergePage(
  base: ToolPageData | undefined,
  current: ToolPageData,
  incoming: ToolPageData,
): ToolPageData {
  return {
    id: current.id,
    title: pickChanged(base?.title, current.title, incoming.title),
    layout: mergeKeyedList(
      base?.layout,
      current.layout,
      incoming.layout,
      (item) => item.i,
      mergeLayoutItem,
    ),
    hidden: mergeStringSets(base?.hidden, current.hidden, incoming.hidden),
  }
}

function mergeCard(
  base: ToolCardConfig | undefined,
  current: ToolCardConfig,
  incoming: ToolCardConfig,
): ToolCardConfig {
  return {
    type: pickRequired(base?.type, current.type, incoming.type),
    name: pickChanged(base?.name, current.name, incoming.name),
    v: pickChanged(base?.v, current.v, incoming.v),
    data: pickRequired(base?.data, current.data, incoming.data),
  }
}

function mergeCards(
  base: Record<string, ToolCardConfig>,
  current: Record<string, ToolCardConfig>,
  incoming: Record<string, ToolCardConfig>,
) {
  const merged = new Map<string, ToolCardConfig>()
  const keys = new Set([
    ...Object.keys(current),
    ...Object.keys(incoming),
    ...Object.keys(base),
  ])
  keys.forEach((key) => {
    const next = mergeKeyedList(
      base[key] === undefined ? [] : [base[key]],
      current[key] === undefined ? [] : [current[key]],
      incoming[key] === undefined ? [] : [incoming[key]],
      () => key,
      mergeCard,
    )[0]
    if (next) merged.set(key, next)
  })
  return Object.fromEntries(merged)
}

export function mergeToolsData(
  currentValue: unknown,
  incoming: ToolsData,
  baseValue: unknown,
): ToolsData {
  const current = isToolsData(currentValue) ? currentValue : null
  const base = isToolsData(baseValue) ? baseValue : undefined
  if (!current) return incoming

  const pages = mergeKeyedList(
    base?.pages,
    current.pages,
    incoming.pages,
    (page) => page.id,
    mergePage,
  )
  const activePageId = pickRequired(
    base?.activePageId,
    current.activePageId,
    incoming.activePageId,
  )
  const cards = mergeCards(base?.cards ?? {}, current.cards, incoming.cards)

  if (
    sameValue(pages, current.pages) &&
    sameValue(cards, current.cards) &&
    activePageId === current.activePageId
  ) {
    return current
  }
  return {
    schemaVersion: 1,
    pages,
    activePageId: pages.some((page) => page.id === activePageId)
      ? activePageId
      : (pages[0]?.id ?? ''),
    cards,
  }
}
