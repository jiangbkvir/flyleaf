import { verticalCompactor } from 'react-grid-layout'
import type { Layout, LayoutItem } from 'react-grid-layout'
import type { ToolLayoutItem, ToolsData } from '@/types'

export const TOOLS_LAYOUT_KEY = String.fromCharCode(
  102, 108, 121, 108, 101, 97, 102, 46, 116, 111, 111, 108, 115, 45, 108, 97, 121, 111, 117,
  116, 45, 118, 49,
)

export const TOOLS_COLS = 12
export const TOOLS_MIN_W = 2
export const TOOLS_MIN_H = 2
export const TOOLS_ROW_HEIGHT = 80
export const TOOLS_ROW_GAP = 12

const INSTANCE_MARK = '#'

export interface ToolSize {
  w: number
  h: number
}

export interface ToolPageState {
  id: string
  title?: string
  layout: ToolLayoutItem[]
  hidden: string[]
}

export interface ToolsStore {
  pages: ToolPageState[]
  activePageId: string
}

export function toolsRowsHeight(rows: number) {
  const safeRows = Math.max(0, Math.round(rows))
  if (safeRows === 0) return 0
  return safeRows * TOOLS_ROW_HEIGHT + (safeRows - 1) * TOOLS_ROW_GAP
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

export function cardTypeOf(instanceId: string) {
  const index = instanceId.indexOf(INSTANCE_MARK)
  return index === -1 ? instanceId : instanceId.slice(0, index)
}

export function isGroupItem(item: ToolLayoutItem): item is ToolLayoutItem & { children: string[] } {
  return Array.isArray(item.children) && item.children.length > 0
}

export function createGroupId(usedIds: Iterable<string>) {
  const used = new Set(usedIds)
  let index = 1
  while (used.has(`group${INSTANCE_MARK}${index}`)) index += 1
  return `group${INSTANCE_MARK}${index}`
}

export function createInstanceId(typeId: string, usedIds: Iterable<string>) {
  const used = new Set(usedIds)
  if (!used.has(typeId)) return typeId
  let index = 2
  while (used.has(`${typeId}${INSTANCE_MARK}${index}`)) index += 1
  return `${typeId}${INSTANCE_MARK}${index}`
}

export function createPageId(usedIds: Iterable<string>) {
  const used = new Set(usedIds)
  let index = 1
  while (used.has(`page-${index}`)) index += 1
  return `page-${index}`
}

function parseLayoutItems(list: unknown): ToolLayoutItem[] {
  if (!Array.isArray(list)) return []
  return list
    .filter((item) => item && typeof (item as Record<string, unknown>).i === 'string')
    .map((item) => {
      const record = item as Record<string, unknown>
      const children = Array.isArray(record.children)
        ? record.children.filter(
            (value): value is string => typeof value === 'string' && value.length > 0,
          )
        : undefined
      const activeId =
        typeof record.activeId === 'string' && record.activeId ? record.activeId : undefined
      return {
        i: record.i as string,
        x: Number.isFinite(record.x) ? Number(record.x) : 0,
        y: Number.isFinite(record.y) ? Number(record.y) : 0,
        w: Number.isFinite(record.w) ? Number(record.w) : TOOLS_MIN_W,
        h: Number.isFinite(record.h) ? Number(record.h) : TOOLS_MIN_H,
        ...(children && children.length > 0 ? { children } : {}),
        ...(activeId ? { activeId } : {}),
      }
    })
}

function parseHidden(list: unknown): string[] {
  return Array.isArray(list)
    ? list.filter((id): id is string => typeof id === 'string')
    : []
}

export function readToolsStore(): ToolsStore {
  if (typeof window === 'undefined') return { pages: [], activePageId: '' }
  try {
    const raw = window.localStorage.getItem(TOOLS_LAYOUT_KEY)
    if (!raw) return { pages: [], activePageId: '' }
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return {
        pages: [{ id: 'page-1', layout: parseLayoutItems(parsed), hidden: [] }],
        activePageId: 'page-1',
      }
    }

    if (Array.isArray(parsed?.pages)) {
      const used = new Set<string>()
      const pages: ToolPageState[] = []
      parsed.pages.forEach((page: unknown, index: number) => {
        if (!page || typeof page !== 'object') return
        const record = page as Record<string, unknown>
        let id = typeof record.id === 'string' && record.id ? record.id : `page-${index + 1}`
        while (used.has(id)) id = `${id}-${index + 1}`
        used.add(id)
        pages.push({
          id,
          title:
            typeof record.title === 'string' && record.title.trim()
              ? record.title.trim()
              : undefined,
          layout: parseLayoutItems(record.layout),
          hidden: parseHidden(record.hidden),
        })
      })
      if (pages.length === 0) return { pages: [], activePageId: '' }
      return {
        pages,
        activePageId: pages.some((page) => page.id === parsed.activePageId)
          ? parsed.activePageId
          : pages[0].id,
      }
    }

    return {
      pages: [
        {
          id: 'page-1',
          layout: parseLayoutItems(parsed?.layout),
          hidden: parseHidden(parsed?.hidden),
        },
      ],
      activePageId: 'page-1',
    }
  } catch {
    return { pages: [], activePageId: '' }
  }
}

export function writeToolsStore(store: ToolsStore) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      TOOLS_LAYOUT_KEY,
      JSON.stringify({
        version: 2,
        pages: store.pages,
        activePageId: store.activePageId,
      }),
    )
  } catch {
    // 存储不可用时忽略
  }
}

export function clampLayoutItem<T extends ToolLayoutItem | LayoutItem>(item: T): T {
  const w = clamp(Math.round(item.w), TOOLS_MIN_W, TOOLS_COLS)
  const h = Math.max(TOOLS_MIN_H, Math.round(item.h))
  return {
    ...item,
    i: item.i,
    x: clamp(Math.round(item.x), 0, TOOLS_COLS - w),
    y: Math.max(0, Math.round(item.y)),
    w,
    h,
  } as T
}

export function packLayout(
  ids: string[],
  defaultSizes: Record<string, ToolSize>,
  startY = 0,
): ToolLayoutItem[] {
  const fallback = { w: TOOLS_MIN_W, h: TOOLS_MIN_H }
  const items: ToolLayoutItem[] = []
  let cursorX = 0
  let cursorY = startY
  let rowH = 0
  for (const id of ids) {
    const size = defaultSizes[id] ?? fallback
    if (cursorX > 0 && cursorX + size.w > TOOLS_COLS) {
      cursorX = 0
      cursorY += rowH
      rowH = 0
    }
    items.push({ i: id, x: cursorX, y: cursorY, w: size.w, h: size.h })
    cursorX += size.w
    rowH = Math.max(rowH, size.h)
  }
  return items
}

export function buildInitialLayout(
  ids: string[],
  defaultSizes: Record<string, ToolSize>,
  stored: ToolLayoutItem[],
  hidden: string[] = [],
  autoAddIds: readonly string[] = ids,
): ToolLayoutItem[] {
  const known = new Set(ids)
  const hiddenSet = new Set(hidden)
  const autoAddSet = new Set(autoAddIds)
  const kept: ToolLayoutItem[] = []
  const seen = new Set<string>()

  for (const item of stored) {
    if (seen.has(item.i)) continue
    if (isGroupItem(item)) {
      const children = item.children.filter((child) => {
        if (seen.has(child)) return false
        if (!known.has(cardTypeOf(child))) return false
        seen.add(child)
        return true
      })
      if (children.length === 0) continue
      seen.add(item.i)
      const activeId =
        item.activeId && children.includes(item.activeId) ? item.activeId : children[0]
      kept.push(clampLayoutItem({ ...item, children, activeId }))
      continue
    }
    if (!known.has(cardTypeOf(item.i))) continue
    seen.add(item.i)
    kept.push(clampLayoutItem(item))
  }

  const present = new Set<string>()
  for (const item of kept) {
    if (isGroupItem(item)) {
      item.children.forEach((child) => present.add(cardTypeOf(child)))
    } else {
      present.add(cardTypeOf(item.i))
    }
  }
  const missing = ids.filter(
    (id) => autoAddSet.has(id) && !present.has(id) && !hiddenSet.has(id),
  )
  if (missing.length > 0) {
    let startY = 0
    for (const item of kept) {
      startY = Math.max(startY, item.y + item.h)
    }
    kept.push(...packLayout(missing, defaultSizes, startY))
  }

  return kept
}

export interface MergeLayoutResult {
  layout: ToolLayoutItem[]
  removedGroupId?: string
}

export interface MergeLayoutRect {
  x: number
  y: number
  w: number
  h: number
}

export interface MergeLayoutOptions {
  /** 合并组的落点与尺寸，通常使用拖动开始时目标卡片的矩形。 */
  rect?: MergeLayoutRect
}

export interface MergeZoneRect {
  left: number
  top: number
  width: number
  height: number
}

export function isPointInCardMergeZone(
  point: { x: number; y: number },
  rect: MergeZoneRect,
) {
  if (rect.width <= 0 || rect.height <= 0) return false
  const insetX = rect.width / 4
  const insetY = rect.height / 4
  return (
    point.x >= rect.left + insetX &&
    point.x <= rect.left + rect.width - insetX &&
    point.y >= rect.top + insetY &&
    point.y <= rect.top + rect.height - insetY
  )
}

export function compactToolLayout(layout: ToolLayoutItem[]): ToolLayoutItem[] {
  const compacted = verticalCompactor.compact(layout as Layout, TOOLS_COLS)
  const originals = new Map(layout.map((item) => [item.i, item]))
  return compacted.flatMap((position) => {
    const original = originals.get(position.i)
    return original ? [{ ...original, x: position.x, y: position.y }] : []
  })
}

/**
 * 把 source 合并进 target。
 * - 两张普通卡片合并成一个带 children 的组合卡片
 * - 任意一侧已经是组合时，保留组合结构并把另一侧的子卡片并入
 * - 组合卡片优先使用 options.rect，否则沿用目标卡片当前矩形
 */
export function mergeLayoutItems(
  layout: ToolLayoutItem[],
  targetId: string,
  sourceId: string,
  options: MergeLayoutOptions = {},
): MergeLayoutResult | null {
  if (targetId === sourceId) return null

  const target = layout.find((item) => item.i === targetId)
  const source = layout.find((item) => item.i === sourceId)
  if (!target || !source) return null

  const sourceChildren = isGroupItem(source) ? source.children : [source.i]
  const rect = options.rect ?? target

  if (!isGroupItem(target) && !isGroupItem(source)) {
    const groupId = createGroupId(layout.map((item) => item.i))
    const group = clampLayoutItem({
      i: groupId,
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h,
      children: [target.i, source.i],
      activeId: source.i,
    })

    return {
      layout: [
        ...layout.filter((item) => item.i !== target.i && item.i !== source.i),
        group,
      ],
    }
  }

  if (isGroupItem(target)) {
    const children = Array.from(new Set([...target.children, ...sourceChildren]))
    return {
      layout: layout
        .filter((item) => item.i !== source.i)
        .map((item) =>
          item.i === target.i
            ? {
                ...item,
                x: rect.x,
                y: rect.y,
                w: rect.w,
                h: rect.h,
                children,
                activeId:
                  sourceChildren[sourceChildren.length - 1] ?? item.activeId ?? children[0],
              }
            : item,
        ),
      ...(isGroupItem(source) ? { removedGroupId: source.i } : {}),
    }
  }

  const children = Array.from(new Set([...(source.children ?? []), target.i]))
  return {
    layout: layout
      .filter((item) => item.i !== target.i)
      .map((item) =>
        item.i === source.i
          ? {
              ...item,
              x: rect.x,
              y: rect.y,
              w: rect.w,
              h: rect.h,
              children,
              activeId: target.i,
            }
          : item,
      ),
  }
}

export function clearPageCards(
  data: ToolsData,
  pageId: string,
  knownIds: readonly string[],
): ToolsData {
  const target = data.pages.find((page) => page.id === pageId)
  if (!target || target.layout.length === 0) return data

  const removedIds = new Set<string>()
  for (const item of target.layout) {
    removedIds.add(item.i)
    if (isGroupItem(item)) item.children.forEach((child) => removedIds.add(child))
  }

  const hidden = Array.from(new Set(knownIds))
  const pages = data.pages.map((page) =>
    page.id === pageId ? { ...page, layout: [], hidden } : page,
  )

  const remainingIds = new Set<string>()
  for (const page of pages) {
    for (const item of page.layout) {
      remainingIds.add(item.i)
      if (isGroupItem(item)) item.children.forEach((child) => remainingIds.add(child))
    }
  }

  const cards = { ...data.cards }
  for (const id of removedIds) {
    if (!remainingIds.has(id)) delete cards[id]
  }

  return { ...data, pages, cards }
}
