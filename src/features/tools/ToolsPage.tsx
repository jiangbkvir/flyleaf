import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  LayoutGrid,
  Layers2,
  Pencil,
  Plus,
  Timer,
  Trash2,
} from 'lucide-react'
import GridLayout, { useContainerWidth, type Layout } from 'react-grid-layout'
import { gridBounds, minSize } from 'react-grid-layout/core'
import 'react-grid-layout/css/styles.css'
import { Toaster, toast } from 'sonner'
import { SITE } from '@/config/site'
import { STATIC_MODE } from '@/lib/runtime'
import { SIXTY_FEEDS, type SixtyFeed } from '@/lib/sixty'
import { useApp } from '@/store/app-store'
import type { ToolLayoutItem, ToolPageData, ToolsData } from '@/types'
import { Header } from '@/components/Header'
import { SettingsSheet, type SettingsTab } from '@/features/settings/SettingsSheet'
import { WallpaperDialog } from '@/features/wallpaper/WallpaperDialog'
import { AccountDialog } from '@/features/account/AccountDialog'
import { PendingDialog } from '@/features/account/PendingDialog'
import { DailyBody, FeedBody } from './FeedCard'
import { HitokotoBody } from './HitokotoCard'
import { useHitokoto } from './use-hitokoto'
import { MemosToolBody, TodosToolBody } from './BoardSection'
import { ConverterBody, CountdownBody, PasswordBody } from './LocalTools'
import { HealthBody } from './HealthCard'
import { CronBody } from './CronCard'
import { WorldClockBody } from './WorldClockCard'
import { WeatherBody } from './WeatherCard'
import { DoubanBody } from './DoubanCard'
import { EpicGamesBody } from './EpicCard'
import { QrDecoderBody, QrGeneratorBody } from './QrCodeCard'
import { DashboardCard } from './DashboardCard'
import { useSixtyFeed } from './use-sixty-feed'
import { TOOL_CATALOG, type ToolCardMeta } from './tool-catalog'
import { createDefaultToolCards, createDefaultToolPages } from './default-pages'
import { ToolCardProvider } from './tool-card-context'
import { CardTabs } from './CardTabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { cn } from '@/lib/utils'
import {
  TOOLS_COLS,
  TOOLS_MIN_H,
  TOOLS_MIN_W,
  TOOLS_ROW_GAP,
  TOOLS_ROW_HEIGHT,
  buildInitialLayout,
  cardTypeOf,
  clampLayoutItem,
  clearPageCards,
  compactToolLayout,
  createGroupId,
  createInstanceId,
  createPageId,
  isPointInCardMergeZone,
  isGroupItem,
  mergeLayoutItems,
  type MergeLayoutRect,
  type ToolSize,
} from './layout'

interface ToolCardDef extends ToolCardMeta {
  body: () => ReactNode
}

function FeedCardItem({ feed }: { feed: SixtyFeed }) {
  const { loading, error, data, retry } = useSixtyFeed(feed)
  return (
    <FeedBody
      rows={data.rows}
      loading={loading}
      error={error}
      onRetry={retry}
      maxItems={feed.kind === 'hot' ? 10 : 12}
    />
  )
}

function DailyCardItem() {
  const { loading, error, data, retry } = useSixtyFeed(SIXTY_FEEDS[0])
  return <DailyBody daily={data.daily ?? null} loading={loading} error={error} onRetry={retry} />
}

function QuoteCardItem() {
  const { text, loading, error } = useHitokoto()
  return <HitokotoBody text={text} loading={loading} error={error} />
}

const CARD_BODIES: Record<string, () => ReactNode> = {
  ...Object.fromEntries(
    SIXTY_FEEDS.map((feed) => [
      feed.id,
      () => (feed.kind === 'daily' ? <DailyCardItem /> : <FeedCardItem feed={feed} />),
    ]),
  ),
  quote: () => <QuoteCardItem />,
  weather: () => <WeatherBody />,
  douban: () => <DoubanBody />,
  'epic-games': () => <EpicGamesBody />,
  password: () => <PasswordBody />,
  countdown: () => <CountdownBody />,
  converter: () => <ConverterBody />,
  health: () => <HealthBody />,
  cron: () => <CronBody />,
  'world-clock': () => <WorldClockBody />,
  'qr-generator': () => <QrGeneratorBody />,
  'qr-decoder': () => <QrDecoderBody />,
  memos: () => <MemosToolBody />,
  todos: () => <TodosToolBody />,
}

const CARD_DEFS: ToolCardDef[] = TOOL_CATALOG.map((meta) => ({
  ...meta,
  body: () => CARD_BODIES[meta.id]?.() ?? null,
}))

const ALL_IDS = CARD_DEFS.map((def) => def.id)
const OPTIONAL_IDS = SIXTY_FEEDS.filter((feed) => feed.kind === 'hot').map(
  (feed) => feed.id,
)
const AUTO_ADD_IDS = ALL_IDS.filter((id) => !OPTIONAL_IDS.includes(id))
const DEFAULT_SIZES = Object.fromEntries(
  CARD_DEFS.map((def) => [def.id, def.size]),
) as Record<string, ToolSize>

function getCardDef(id: string) {
  return CARD_DEFS.find((def) => def.id === id)
}

function pageLabel(page: ToolPageData, index: number) {
  return page.title?.trim() || `第 ${index + 1} 页`
}

function cardDisplayTitle(instanceId: string, cards: ToolsData['cards']) {
  const card = cards[instanceId]
  if (card?.name?.trim()) return card.name.trim()
  const def = getCardDef(cardTypeOf(instanceId))
  return def?.title ?? cardTypeOf(instanceId)
}

function SingleToolCard({
  instanceId,
  onDelete,
  onDuplicate,
  onRename,
  onUngroup,
}: {
  instanceId: string
  onDelete: () => void
  onDuplicate: () => void
  onRename: () => void
  onUngroup?: () => void
}) {
  const { tools } = useApp()
  const typeId = cardTypeOf(instanceId)
  const def = getCardDef(typeId)
  const config = tools.cards[instanceId]
  if (!def) return null
  const title = config?.name?.trim() || def.title
  return (
    <ToolCardProvider instanceId={instanceId} type={typeId}>
      <DashboardCard
        title={title}
        label={title}
        icon={def.icon}
        maxRows={def.maxRows}
        fillFullscreen={typeId === 'world-clock'}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        onRename={onRename}
        onUngroup={onUngroup}
      >
        {def.body()}
      </DashboardCard>
    </ToolCardProvider>
  )
}

function ToolLayoutCard({
  item,
  onDelete,
  onDuplicate,
  onRenameCard,
  onRenameGroup,
  onSetActive,
  onUngroup,
}: {
  item: ToolLayoutItem
  onDelete: () => void
  onDuplicate: () => void
  onRenameCard: (instanceId: string) => void
  onRenameGroup: () => void
  onSetActive: (groupId: string, childId: string) => void
  onUngroup: (groupId: string, childId: string) => void
}) {
  const { tools } = useApp()
  if (!isGroupItem(item)) {
    return (
      <SingleToolCard
        instanceId={item.i}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        onRename={() => onRenameCard(item.i)}
      />
    )
  }

  const activeId =
    item.activeId && item.children.includes(item.activeId)
      ? item.activeId
      : item.children[0]
  const activeDef = getCardDef(cardTypeOf(activeId))
  if (!activeDef) return null
  const groupName = tools.cards[item.i]?.name?.trim()
  const title = groupName || cardDisplayTitle(activeId, tools.cards)

  return (
    <ToolCardProvider instanceId={activeId} type={cardTypeOf(activeId)}>
      <DashboardCard
        title={title}
        label={title}
        icon={activeDef.icon}
        maxRows={activeDef.maxRows}
        fillFullscreen={activeDef.id === 'world-clock'}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        onRename={() => onRenameCard(activeId)}
        onUngroup={() => onUngroup(item.i, activeId)}
        menuExtra={
          <DropdownMenuItem onSelect={onRenameGroup}>
            <Pencil className="size-3.5" />
            重命名合并组
          </DropdownMenuItem>
        }
        bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden p-0"
      >
        <div className="border-b border-[var(--line)] px-3 py-2">
          <CardTabs
            value={activeId}
            options={item.children.map((childId) => ({
              value: childId,
              label: cardDisplayTitle(childId, tools.cards),
            }))}
            onChange={(childId) => onSetActive(item.i, childId)}
            label="合并卡片"
            className="max-w-full"
          />
        </div>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5">
          {activeDef.body()}
        </div>
      </DashboardCard>
    </ToolCardProvider>
  )
}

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

function normalizeStore(data: ToolsData): { data: ToolsData; changed: boolean } {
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

  return {
    changed,
    data: changed ? { ...data, pages, activePageId } : data,
  }
}

interface MergeCandidate {
  targetId: string
  layoutRect: MergeLayoutRect
  screenRect: { left: number; top: number; width: number; height: number }
}

function ToolsPage() {
  const { width, containerRef, mounted } = useContainerWidth()
  const { tools, setTools } = useApp()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<ToolPageData | null>(null)
  const [groupDialog, setGroupDialog] = useState<ToolLayoutItem | null>(null)
  const [groupValue, setGroupValue] = useState('')
  const [cardDialog, setCardDialog] = useState<string | null>(null)
  const [cardValue, setCardValue] = useState('')
  const [clearOpen, setClearOpen] = useState(false)
  const [emptyAddOpen, setEmptyAddOpen] = useState(false)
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
  const normalized = useMemo(() => normalizeStore(tools), [tools])
  const store = normalized.data

  useEffect(() => {
    if (normalized.changed) setTools(normalized.data)
  }, [normalized, setTools])

  const activePage =
    store.pages.find((page) => page.id === store.activePageId) ?? store.pages[0]
  const activeIndex = store.pages.findIndex((page) => page.id === activePage.id)
  const desiredLayoutIdsRef = useRef(new Set<string>())
  desiredLayoutIdsRef.current = new Set(activePage.layout.map((item) => item.i))

  function openSettings(tab: SettingsTab) {
    setSettingsTab(tab)
    setSettingsOpen(true)
  }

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
    toast.success('已清空当前页卡片')
  }

  function duplicatePage() {
    commitStore((prev) => {
      const source = prev.pages.find((page) => page.id === prev.activePageId) ?? prev.pages[0]
      if (!source) return prev
      const id = createPageId(prev.pages.map((page) => page.id))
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
            title: source.title ? `${source.title} 副本` : undefined,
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

  function openRename() {
    setRenameValue(activePage.title?.trim() ?? '')
    setRenameOpen(true)
  }

  function applyRename() {
    const title = renameValue.trim()
    updateActivePage((page) => ({ ...page, title: title || undefined }))
    setRenameOpen(false)
  }

  function handleLayoutChange(next: Layout) {
    const nextIds = next.map((item) => item.i)
    const desiredIds = desiredLayoutIdsRef.current
    if (
      nextIds.length !== desiredIds.size ||
      nextIds.some((id) => !desiredIds.has(id))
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
    const def = getCardDef(typeId)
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

  return (
    <div className="relative isolate min-h-svh text-fg">
      <Header homeIcon onOpenSettings={() => openSettings('appearance')} />

      {store.pages.length > 1 ? (
        <nav aria-label="工具页切换">
          <button
            type="button"
            aria-label="上一页"
            title="上一页（←）"
            onClick={() => stepPage(-1)}
            className="fixed left-1 top-1/2 z-40 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--line)] bg-tile/80 text-fg-subtle shadow-lg backdrop-blur-md transition hover:text-fg sm:left-4 sm:size-10"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="下一页"
            title="下一页（→）"
            onClick={() => stepPage(1)}
            className="fixed right-1 top-1/2 z-40 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--line)] bg-tile/80 text-fg-subtle shadow-lg backdrop-blur-md transition hover:text-fg sm:right-4 sm:size-10"
          >
            <ChevronRight className="size-5" />
          </button>
        </nav>
      ) : null}

      <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex h-8 min-w-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-tile/80 px-3 text-xs font-medium text-fg shadow-lg backdrop-blur-md transition hover:bg-tile"
            >
              <Layers2 className="size-3.5 shrink-0 text-accent" />
              <span className="max-w-32 truncate">{pageLabel(activePage, activeIndex)}</span>
              <span className="shrink-0 text-[10px] tabular-nums text-fg-subtle">
                {activeIndex + 1}/{store.pages.length}
              </span>
              <ChevronDown className="size-3.5 shrink-0 text-fg-subtle" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="center" className="w-60">
            <div className="px-2 py-1.5 text-[11px] font-medium tracking-wide text-fg-subtle">
              工具页 · {store.pages.length} 页
            </div>
            {store.pages.map((page, index) => (
              <DropdownMenuItem
                key={page.id}
                onSelect={() => goToPage(page.id)}
                className="gap-2"
              >
                <span className="flex size-4 shrink-0 items-center justify-center text-accent">
                  {page.id === activePage.id ? <Check className="size-3.5" /> : null}
                </span>
                <span className="min-w-0 flex-1 truncate">{pageLabel(page, index)}</span>
                <span className="shrink-0 text-[10px] tabular-nums text-fg-subtle">
                  {index + 1}/{store.pages.length}
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={addBlankPage}>
              <Plus className="size-3.5" />
              新增页面
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={duplicatePage}>
              <Copy className="size-3.5" />
              复制当前页为新页
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={openRename}>
              <Pencil className="size-3.5" />
              重命名当前页
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => setClearOpen(true)}
              className="text-red-500 focus:text-red-500"
            >
              <Trash2 className="size-3.5" />
              清空当前页
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={store.pages.length <= 1}
              onSelect={() => setDeleteTarget(activePage)}
              className="text-red-500 focus:text-red-500 data-[disabled]:pointer-events-none data-[disabled]:opacity-40"
            >
              <Trash2 className="size-3.5" />
              删除当前页
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-24 sm:px-6 md:pt-28">
        <div className="mb-3 flex items-center justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-tile/70 px-3 text-xs font-medium text-fg-subtle backdrop-blur transition hover:text-fg"
              >
                <Plus className="size-3.5" />
                新增卡片
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-80 w-56 overflow-y-auto">
              {CARD_DEFS.map((def) => (
                <DropdownMenuItem key={def.id} onSelect={() => handleAdd(def.id)}>
                  <span className="text-accent">{def.icon}</span>
                  {def.title}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div ref={containerRef} className="w-full">
          {activePage.layout.length === 0 ? (
            <div className="glass-panel glass-card animate-tab-panel-in flex min-h-[340px] flex-col items-center justify-center rounded-[20px] px-6 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                <LayoutGrid className="size-6" />
              </span>
              <h2 className="mt-4 text-base font-semibold text-fg">
                快来添加你的第一张卡片吧
              </h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-fg-subtle">
                从天气、待办、热榜或时钟开始，把这一页变成你的每日工作台。
              </p>
              <DropdownMenu
                open={emptyAddOpen}
                onOpenChange={setEmptyAddOpen}
              >
                <DropdownMenuTrigger asChild>
                  <Button size="sm" className="mt-5">
                    <Plus className="size-4" />
                    添加卡片
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="max-h-80 w-56 overflow-y-auto">
                  {CARD_DEFS.map((def) => (
                    <DropdownMenuItem key={def.id} onSelect={() => handleAdd(def.id)}>
                      <span className="text-accent">{def.icon}</span>
                      {def.title}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : mounted ? (
            <GridLayout
              key={activePage.id}
              className="animate-tab-panel-in"
              width={width}
              layout={activePage.layout}
              onLayoutChange={handleLayoutChange}
              onDragStart={handleDragStart}
              onDrag={handleDrag}
              onDragStop={handleDragStop}
              gridConfig={{
                cols: TOOLS_COLS,
                rowHeight: TOOLS_ROW_HEIGHT,
                margin: [TOOLS_ROW_GAP, TOOLS_ROW_GAP],
                containerPadding: [0, 0],
                maxRows: Infinity,
              }}
              dragConfig={{ handle: '.drag-handle', cancel: 'button, a', threshold: 3 }}
              resizeConfig={{ handles: ['se'] }}
              constraints={[gridBounds, minSize(TOOLS_MIN_W, TOOLS_MIN_H)]}
            >
              {activePage.layout.map((item) => (
                <div
                  key={item.i}
                  data-tool-card-id={item.i}
                  className={cn(
                    'h-full min-h-0 rounded-[20px] transition-[box-shadow,transform,opacity] duration-200',
                    draggingId === item.i && 'pointer-events-none z-20 opacity-95',
                  )}
                >
                  <ToolLayoutCard
                    item={item}
                    onDelete={() => handleDelete(item.i)}
                    onDuplicate={() => duplicateCard(item)}
                    onRenameCard={(instanceId) => {
                      setCardDialog(instanceId)
                      setCardValue(tools.cards[instanceId]?.name ?? '')
                    }}
                    onRenameGroup={() => {
                      setGroupDialog(item)
                      setGroupValue(tools.cards[item.i]?.name ?? '')
                    }}
                    onSetActive={setGroupActive}
                    onUngroup={ungroupCard}
                  />
                </div>
              ))}
            </GridLayout>
          ) : null}
        </div>

        <footer className="mt-10 pb-4 text-center text-[10px] tracking-[0.18em] text-fg-subtle">
          <Timer className="mr-1 inline size-3" />
          资讯来源：60s API（{SITE.name}） · 本地优先，数据只属于你
        </footer>
      </main>

      {mergePreview && typeof document !== 'undefined'
        ? createPortal(
            <div
              aria-hidden
              className="animate-fade-in pointer-events-none fixed z-[65] rounded-[20px] border-2 border-accent/70 bg-accent/10 shadow-xl shadow-accent/20"
              style={{
                left: mergePreview.screenRect.left,
                top: mergePreview.screenRect.top,
                width: mergePreview.screenRect.width,
                height: mergePreview.screenRect.height,
              }}
            >
              <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-accent-fg shadow-lg">
                <Layers2 className="size-3.5" />
                松手合并
              </span>
            </div>,
            document.body,
          )
        : null}

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title="清空当前页卡片？"
        description={`“${pageLabel(activePage, activeIndex)}”里的所有卡片都会被移除，其他工具页不受影响。`}
        confirmLabel="清空"
        onConfirm={clearActivePage}
      />

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>重命名工具页</DialogTitle>
            <DialogDescription>
              留空将恢复默认名称“第 {activeIndex + 1} 页”。
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={renameValue}
            maxLength={24}
            placeholder={pageLabel(activePage, activeIndex)}
            onChange={(event) => setRenameValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                applyRename()
              }
            }}
          />
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRenameOpen(false)}>
              取消
            </Button>
            <Button onClick={applyRename}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>删除这个工具页？</DialogTitle>
            <DialogDescription>
              “{deleteTarget ? pageLabel(deleteTarget, store.pages.indexOf(deleteTarget)) : ''}
              ”里的卡片布局会一并删除，此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteTarget) deletePage(deleteTarget.id)
                setDeleteTarget(null)
              }}
            >
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={groupDialog !== null}
        onOpenChange={(open) => {
          if (!open) setGroupDialog(null)
        }}
      >
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>重命名合并组</DialogTitle>
            <DialogDescription>留空则标题栏显示当前激活卡片的名称。</DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={groupValue}
            maxLength={24}
            placeholder="组合卡片"
            onChange={(event) => setGroupValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && groupDialog) {
                event.preventDefault()
                renameCard(groupDialog.i, groupValue)
                setGroupDialog(null)
              }
            }}
          />
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setGroupDialog(null)}>
              取消
            </Button>
            <Button
              onClick={() => {
                if (groupDialog) renameCard(groupDialog.i, groupValue)
                setGroupDialog(null)
              }}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={cardDialog !== null}
        onOpenChange={(open) => {
          if (!open) setCardDialog(null)
        }}
      >
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>重命名卡片</DialogTitle>
            <DialogDescription>留空则恢复为该卡片的默认名称。</DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={cardValue}
            maxLength={24}
            placeholder={cardDialog ? getCardDef(cardTypeOf(cardDialog))?.title : '卡片名称'}
            onChange={(event) => setCardValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && cardDialog) {
                event.preventDefault()
                renameCard(cardDialog, cardValue)
                setCardDialog(null)
              }
            }}
          />
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCardDialog(null)}>
              取消
            </Button>
            <Button
              onClick={() => {
                if (cardDialog) renameCard(cardDialog, cardValue)
                setCardDialog(null)
              }}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        tab={settingsTab}
        onTabChange={setSettingsTab}
        onOpenWallpaper={() => setWallpaperOpen(true)}
      />
      <WallpaperDialog open={wallpaperOpen} onOpenChange={setWallpaperOpen} />
      {STATIC_MODE ? null : (
        <>
          <AccountDialog />
          <PendingDialog />
        </>
      )}

      {createPortal(
        <Toaster
          position="top-center"
          offset={18}
          toastOptions={{
            classNames: {
              toast: 'sonner-toast',
            },
          }}
        />,
        document.body,
      )}
    </div>
  )
}

export default ToolsPage
