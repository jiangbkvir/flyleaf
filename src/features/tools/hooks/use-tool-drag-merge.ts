import { useMemo, useRef, useState } from 'react'
import type { Layout } from 'react-grid-layout'
import type { ToolLayoutItem, ToolPageData, ToolsData } from '@/types'
import {
  clampLayoutItem,
  compactToolLayout,
  isPointInCardMergeZone,
  mergeLayoutItems,
  type MergeLayoutRect,
} from '@/lib/model/tools/layout'

export interface MergeCandidate {
  targetId: string
  layoutRect: MergeLayoutRect
  screenRect: { left: number; top: number; width: number; height: number }
}

interface ToolDragMergeOptions {
  activePage: ToolPageData
  commitStore: (updater: (prev: ToolsData) => ToolsData) => void
}

export function useToolDragMerge({
  activePage,
  commitStore,
}: ToolDragMergeOptions) {
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [mergePreview, setMergePreview] = useState<MergeCandidate | null>(null)
  const mergeCandidateRef = useRef<MergeCandidate | null>(null)
  const dragStartLayoutRef = useRef<ToolLayoutItem[]>([])
  const dragStartRectsRef = useRef<
    Map<string, { left: number; top: number; width: number; height: number }>
  >(new Map())
  const pendingMergeRef = useRef<{
    targetId: string
    sourceId: string
    rect: MergeLayoutRect
  } | null>(null)

  const desiredLayoutIds = useMemo(
    () => new Set(activePage.layout.map((item) => item.i)),
    [activePage.layout],
  )

  function handleLayoutChange(next: Layout) {
    const nextIds = next.map((item) => item.i)
    if (
      nextIds.length !== desiredLayoutIds.size ||
      nextIds.some((id) => !desiredLayoutIds.has(id))
    ) {
      return
    }
    const pending = pendingMergeRef.current
    pendingMergeRef.current = null
    commitStore((prev) => {
      const active = prev.pages.find((page) => page.id === prev.activePageId)
      if (!active) return prev
      const byId = new Map(active.layout.map((item) => [item.i, item]))
      let layout = next.map((item) => {
        const current = byId.get(item.i)
        return clampLayoutItem({
          ...(current ?? { i: item.i }),
          ...item,
          ...(current?.children ? { children: current.children } : {}),
          ...(current?.activeId ? { activeId: current.activeId } : {}),
        })
      })
      let cards = prev.cards
      if (pending) {
        const merged = mergeLayoutItems(layout, pending.targetId, pending.sourceId, {
          rect: pending.rect,
        })
        if (merged) {
          layout = compactToolLayout(merged.layout)
          if (merged.removedGroupId) {
            cards = { ...prev.cards }
            delete cards[merged.removedGroupId]
          }
        }
      }
      return {
        ...prev,
        cards,
        pages: prev.pages.map((page) =>
          page.id === active.id ? { ...page, layout } : page,
        ),
      }
    })
  }

  function flushPendingMerge() {
    const pending = pendingMergeRef.current
    if (!pending) return
    pendingMergeRef.current = null
    commitStore((prev) => {
      const active = prev.pages.find((page) => page.id === prev.activePageId)
      if (!active) return prev
      const merged = mergeLayoutItems(active.layout, pending.targetId, pending.sourceId, {
        rect: pending.rect,
      })
      if (!merged) return prev
      const cards = { ...prev.cards }
      if (merged.removedGroupId) delete cards[merged.removedGroupId]
      return {
        ...prev,
        cards,
        pages: prev.pages.map((page) =>
          page.id === active.id ? { ...page, layout: compactToolLayout(merged.layout) } : page,
        ),
      }
    })
  }

  function handleDragStart(layout: Layout, oldItem: Layout[number] | null) {
    setDraggingId(oldItem?.i ?? null)
    dragStartLayoutRef.current = (layout as ToolLayoutItem[]).map((item) => ({
      ...item,
      ...(item.children ? { children: [...item.children] } : {}),
    }))
    dragStartRectsRef.current = new Map(
      [...document.querySelectorAll<HTMLElement>('[data-tool-card-id]')].flatMap((element) => {
        const id = element.dataset.toolCardId
        if (!id) return []
        const rect = element.getBoundingClientRect()
        return [
          [
            id,
            {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
            },
          ] as const,
        ]
      }),
    )
    mergeCandidateRef.current = null
    setMergePreview(null)
    pendingMergeRef.current = null
  }

  function pointOfEvent(event: Event) {
    const point = event as MouseEvent & {
      changedTouches?: TouchList
      touches?: TouchList
    }
    const touch = point.changedTouches?.[0] ?? point.touches?.[0]
    const x = touch?.clientX ?? point.clientX
    const y = touch?.clientY ?? point.clientY
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
  }

  function cardAtPoint(event: Event, excludeId?: string) {
    const point = pointOfEvent(event)
    if (!point) return null
    for (const [id, rect] of dragStartRectsRef.current) {
      if (
        id !== excludeId &&
        point.x >= rect.left &&
        point.x <= rect.left + rect.width &&
        point.y >= rect.top &&
        point.y <= rect.top + rect.height
      ) {
        return { id, point, rect }
      }
    }
    return null
  }

  function clearMergeCandidate() {
    if (!mergeCandidateRef.current) return
    mergeCandidateRef.current = null
    setMergePreview(null)
  }

  function updateMergeCandidate(event: Event, draggingIdValue: string | null) {
    if (!draggingIdValue) return null
    const point = pointOfEvent(event)
    if (!point) return null

    const current = mergeCandidateRef.current
    if (current && isPointInCardMergeZone(point, current.screenRect)) {
      return current
    }

    const hit = cardAtPoint(event, draggingIdValue)
    if (!hit || !isPointInCardMergeZone(hit.point, hit.rect)) {
      clearMergeCandidate()
      return null
    }

    const targetItem =
      dragStartLayoutRef.current.find((item) => item.i === hit.id) ??
      activePage.layout.find((item) => item.i === hit.id)
    if (!targetItem) {
      clearMergeCandidate()
      return null
    }

    const candidate: MergeCandidate = {
      targetId: hit.id,
      layoutRect: {
        x: targetItem.x,
        y: targetItem.y,
        w: targetItem.w,
        h: targetItem.h,
      },
      screenRect: {
        left: hit.rect.left,
        top: hit.rect.top,
        width: hit.rect.width,
        height: hit.rect.height,
      },
    }
    mergeCandidateRef.current = candidate
    setMergePreview(candidate)
    return candidate
  }

  function handleDrag(
    _layout: Layout,
    oldItem: Layout[number] | null,
    newItem: Layout[number] | null,
    _placeholder: Layout[number] | null,
    event: Event,
  ) {
    void _placeholder
    const dragging = newItem ?? oldItem
    if (!dragging) return
    setDraggingId(dragging.i)
    updateMergeCandidate(event, dragging.i)
  }

  function handleDragStop(
    _layout: Layout,
    oldItem: Layout[number] | null,
    newItem: Layout[number] | null,
    _placeholder: Layout[number] | null,
    event: Event,
  ) {
    void _placeholder
    const dragging = newItem ?? oldItem
    const point = pointOfEvent(event)
    const current = mergeCandidateRef.current
    const candidate =
      dragging && point && current && isPointInCardMergeZone(point, current.screenRect)
        ? current
        : null
    setDraggingId(null)
    setMergePreview(null)
    mergeCandidateRef.current = null
    if (dragging && candidate) {
      pendingMergeRef.current = {
        targetId: candidate.targetId,
        sourceId: dragging.i,
        rect: candidate.layoutRect,
      }
      window.setTimeout(flushPendingMerge, 0)
    }
  }

  return {
    draggingId,
    mergePreview,
    handleLayoutChange,
    handleDragStart,
    handleDrag,
    handleDragStop,
  }
}
