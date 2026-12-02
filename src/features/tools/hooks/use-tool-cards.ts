import { useState } from 'react'
import { useApp } from '@/store/app-store'
import type { ToolLayoutItem, ToolPageData, ToolsData } from '@/types'
import {
  TOOLS_MIN_W,
  cardTypeOf,
  clampLayoutItem,
  createGroupId,
  createInstanceId,
  isGroupItem,
} from '@/lib/model/tools/layout'
import { WIDGET_IDS, getWidget } from '@/widgets/registry'

const ALL_IDS = WIDGET_IDS

interface ToolCardsOptions {
  commitStore: (updater: (prev: ToolsData) => ToolsData) => void
  updateActivePage: (updater: (page: ToolPageData) => ToolPageData) => void
}

export function useToolCards({
  commitStore,
  updateActivePage,
}: ToolCardsOptions) {
  const { tools, setTools } = useApp()
  const [groupDialog, setGroupDialog] = useState<ToolLayoutItem | null>(null)
  const [groupValue, setGroupValue] = useState('')
  const [cardDialog, setCardDialog] = useState<string | null>(null)
  const [cardValue, setCardValue] = useState('')
  const [widgetSettingsId, setWidgetSettingsId] = useState<string | null>(null)

  function handleDelete(instanceId: string) {
    commitStore((prev) => {
      const active = prev.pages.find((page) => page.id === prev.activePageId)
      if (!active) return prev
      const target = active.layout.find((item) => item.i === instanceId)
      if (!target) return prev
      const removedCardIds = isGroupItem(target) ? [...target.children] : [target.i]
      const removedConfigIds = isGroupItem(target)
        ? [...target.children, target.i]
        : [target.i]
      const layout = active.layout.filter((item) => item.i !== instanceId)
      const presentTypes = new Set(
        layout.flatMap((item) =>
          isGroupItem(item) ? item.children.map(cardTypeOf) : [cardTypeOf(item.i)],
        ),
      )
      const hidden = active.hidden.filter(
        (id) => ALL_IDS.includes(id) && !presentTypes.has(id),
      )
      removedCardIds.forEach((removedId) => {
        const typeId = cardTypeOf(removedId)
        if (!presentTypes.has(typeId) && !hidden.includes(typeId)) hidden.push(typeId)
      })
      const remainingIds = new Set(
        prev.pages.flatMap((page) =>
          (page.id === active.id ? layout : page.layout).flatMap((item) =>
            isGroupItem(item) ? [item.i, ...item.children] : [item.i],
          ),
        ),
      )
      const cards = { ...prev.cards }
      removedConfigIds.forEach((removedId) => {
        if (!remainingIds.has(removedId)) delete cards[removedId]
      })
      return {
        ...prev,
        cards,
        pages: prev.pages.map((page) =>
          page.id === active.id ? { ...page, layout, hidden } : page,
        ),
      }
    })
  }

  function ungroupCard(groupId: string, childId: string) {
    commitStore((prev) => {
      const active = prev.pages.find((page) => page.id === prev.activePageId)
      if (!active) return prev
      const group = active.layout.find((item) => item.i === groupId)
      if (!group || !isGroupItem(group) || !group.children.includes(childId)) return prev
      const children = group.children.filter((id) => id !== childId)
      let removedGroup = false
      const layout = active.layout.flatMap((item) => {
        if (item.i !== groupId) return [item]
        const nextItems: ToolLayoutItem[] = []
        const splitX = Math.min(group.x + group.w - TOOLS_MIN_W, group.x + Math.max(2, group.w - 3))
        nextItems.push(
          clampLayoutItem({
            i: childId,
            x: splitX,
            y: group.y,
            w: 3,
            h: group.h,
          }),
        )
        if (children.length > 1) {
          nextItems.push({
            ...group,
            w: Math.max(TOOLS_MIN_W, splitX - group.x),
            children,
            activeId: children.includes(group.activeId ?? '') ? group.activeId : children[0],
          })
        } else if (children.length === 1) {
          removedGroup = true
          nextItems.push(
            clampLayoutItem({
              i: children[0],
              x: group.x,
              y: group.y,
              w: Math.max(TOOLS_MIN_W, splitX - group.x),
              h: group.h,
            }),
          )
        } else {
          removedGroup = true
        }
        return nextItems
      })
      const cards = { ...prev.cards }
      if (removedGroup) {
        const remainingIds = new Set(
          prev.pages.flatMap((page) =>
            (page.id === active.id ? layout : page.layout).flatMap((entry) =>
              isGroupItem(entry) ? [entry.i, ...entry.children] : [entry.i],
            ),
          ),
        )
        if (!remainingIds.has(groupId)) delete cards[groupId]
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

  function setGroupActive(groupId: string, childId: string) {
    updateActivePage((page) => ({
      ...page,
      layout: page.layout.map((item) =>
        item.i === groupId && isGroupItem(item) && item.children.includes(childId)
          ? { ...item, activeId: childId }
          : item,
      ),
    }))
  }

  function renameCard(instanceId: string, name: string) {
    setTools((prev) => {
      const trimmed = name.trim()
      const existing = prev.cards[instanceId]
      const type = existing?.type ?? cardTypeOf(instanceId)
      if (!trimmed) {
        if (!existing?.name) return prev
        const nextCard = { ...existing }
        delete nextCard.name
        return { ...prev, cards: { ...prev.cards, [instanceId]: nextCard } }
      }
      return {
        ...prev,
        cards: {
          ...prev.cards,
          [instanceId]: {
            ...existing,
            type,
            data: existing?.data ?? {},
            name: trimmed,
          },
        },
      }
    })
  }

  function handleAdd(typeId: string, sourceInstanceId?: string) {
    const def = getWidget(typeId)
    if (!def) return
    commitStore((prev) => {
      const active = prev.pages.find((page) => page.id === prev.activePageId)
      if (!active) return prev
      const usedIds = new Set([
        ...prev.pages.flatMap((page) =>
          page.layout.flatMap((item) =>
            isGroupItem(item) ? [item.i, ...item.children] : [item.i],
          ),
        ),
        ...Object.keys(prev.cards),
      ])
      const maxY = active.layout.reduce((max, item) => Math.max(max, item.y + item.h), 0)
      const instanceId = createInstanceId(typeId, usedIds)
      const item = clampLayoutItem({
        i: instanceId,
        x: 0,
        y: maxY,
        w: def.size.w,
        h: def.size.h,
      })
      const source = sourceInstanceId ? prev.cards[sourceInstanceId] : undefined
      const cards = { ...prev.cards }
      if (source) {
        cards[instanceId] = {
          type: source.type,
          ...(source.name ? { name: source.name } : {}),
          ...(source.v ? { v: source.v } : {}),
          data: JSON.parse(JSON.stringify(source.data)) as Record<string, unknown>,
        }
      }
      return {
        ...prev,
        pages: prev.pages.map((page) =>
          page.id === active.id
            ? {
                ...page,
                layout: [...page.layout, item],
                hidden: page.hidden.filter((hiddenId) => hiddenId !== typeId),
              }
            : page,
        ),
        cards,
      }
    })
  }

  function duplicateCard(item: ToolLayoutItem) {
    if (isGroupItem(item)) {
      commitStore((prev) => {
        const active = prev.pages.find((page) => page.id === prev.activePageId)
        if (!active) return prev
        const source = active.layout.find((entry) => entry.i === item.i)
        if (!source || !isGroupItem(source)) return prev
        const usedIds = new Set(
          prev.pages.flatMap((page) =>
            page.layout.flatMap((entry) =>
              isGroupItem(entry) ? [entry.i, ...entry.children] : [entry.i],
            ),
          ),
        )
        const cards = { ...prev.cards }
        const children = source.children.map((childId) => {
          const nextId = createInstanceId(cardTypeOf(childId), usedIds)
          usedIds.add(nextId)
          const config = prev.cards[childId]
          if (config) {
            cards[nextId] = {
              type: config.type,
              ...(config.name ? { name: config.name } : {}),
              ...(config.v ? { v: config.v } : {}),
              data: JSON.parse(JSON.stringify(config.data)) as Record<string, unknown>,
            }
          }
          return nextId
        })
        const groupId = createGroupId(usedIds)
        const maxY = active.layout.reduce((max, entry) => Math.max(max, entry.y + entry.h), 0)
        const activeIndex = source.activeId ? source.children.indexOf(source.activeId) : 0
        const groupConfig = prev.cards[source.i]
        if (groupConfig?.name?.trim()) {
          cards[groupId] = {
            type: groupConfig.type || 'group',
            name: groupConfig.name,
            data: JSON.parse(JSON.stringify(groupConfig.data ?? {})) as Record<string, unknown>,
          }
        }
        return {
          ...prev,
          cards,
          pages: prev.pages.map((page) =>
            page.id === active.id
              ? {
                  ...page,
                  layout: [
                    ...page.layout,
                    clampLayoutItem({
                      ...source,
                      i: groupId,
                      y: maxY,
                      children,
                      activeId: children[Math.max(0, activeIndex)] ?? children[0],
                    }),
                  ],
                }
              : page,
          ),
        }
      })
      return
    }
    handleAdd(cardTypeOf(item.i), item.i)
  }

  function openRenameCard(instanceId: string) {
    setCardDialog(instanceId)
    setCardValue(tools.cards[instanceId]?.name ?? '')
  }

  function openRenameGroup(item: ToolLayoutItem) {
    setGroupDialog(item)
    setGroupValue(tools.cards[item.i]?.name ?? '')
  }

  return {
    groupDialog,
    setGroupDialog,
    groupValue,
    setGroupValue,
    cardDialog,
    setCardDialog,
    cardValue,
    setCardValue,
    widgetSettingsId,
    setWidgetSettingsId,
    handleDelete,
    ungroupCard,
    setGroupActive,
    renameCard,
    handleAdd,
    duplicateCard,
    openRenameCard,
    openRenameGroup,
  }
}
