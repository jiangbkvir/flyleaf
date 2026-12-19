import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { MoreHorizontal, RotateCcw, StickyNote, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  clampPanelRect,
  defaultPanelRect,
  snapPanelRect,
  type PanelRect,
  type Viewport,
} from '@/lib/ui/panel-drag'
import { cn } from '@/lib/utils'
import type { BoardTab } from '@/types'
import { useI18n } from '@/lib/i18n'
import { BoardBody, BoardTabs } from './BoardContent'
import { readPanelState, writePanelState } from './panel-state'

function currentViewport(): Viewport {
  if (typeof window === 'undefined') return { width: 1280, height: 800 }
  return { width: window.innerWidth, height: window.innerHeight }
}

type DragMode = 'move' | 'resize'

interface DragState {
  pointerId: number
  mode: DragMode
  startX: number
  startY: number
  rect: PanelRect
}

export function BoardPanel({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()
  const [initial] = useState(() => readPanelState())
  const [rect, setRect] = useState<PanelRect>(() =>
    initial.rect
      ? clampPanelRect(initial.rect, currentViewport())
      : defaultPanelRect(currentViewport()),
  )
  const [tab, setTab] = useState<BoardTab>(initial.tab)
  const [dragging, setDragging] = useState<DragMode | null>(null)
  const dragRef = useRef<DragState | null>(null)

  useEffect(() => {
    writePanelState({ rect, tab })
  }, [rect, tab])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (event.defaultPrevented) return
      onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    function onResize() {
      setRect((current) => clampPanelRect(current, currentViewport()))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (!dragging) return
    const previous = document.body.style.userSelect
    document.body.style.userSelect = 'none'
    return () => {
      document.body.style.userSelect = previous
    }
  }, [dragging])

  function beginDrag(event: ReactPointerEvent<HTMLElement>, mode: DragMode) {
    if (event.button !== 0) return
    if (mode === 'move' && (event.target as HTMLElement).closest('[data-panel-control]')) {
      return
    }
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      rect,
    }
    setDragging(mode)
  }

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    const viewport = currentViewport()
    setRect(
      clampPanelRect(
        drag.mode === 'move'
          ? { ...drag.rect, x: drag.rect.x + dx, y: drag.rect.y + dy }
          : { ...drag.rect, width: drag.rect.width + dx, height: drag.rect.height + dy },
        viewport,
      ),
    )
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    setDragging(null)
    const viewport = currentViewport()
    setRect((current) => snapPanelRect(clampPanelRect(current, viewport), viewport))
  }

  function resetPosition() {
    setRect(defaultPanelRect(currentViewport()))
  }

  const dragHandlers = {
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  }

  return (
    <div
      role="dialog"
      aria-label={t('boardPanel.label')}
      style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      className="glass-panel animate-board-in fixed z-[45] flex flex-col overflow-hidden rounded-[24px] text-fg"
    >
      <div
        onPointerDown={(event) => beginDrag(event, 'move')}
        {...dragHandlers}
        className={cn(
          'flex shrink-0 touch-none select-none items-center gap-2 border-b border-[var(--panel-border)] px-3 py-2',
          dragging === 'move' ? 'cursor-grabbing' : 'cursor-grab',
        )}
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-tile text-fg-muted">
          <StickyNote className="size-3.5" strokeWidth={1.9} />
        </span>
        <span className="text-[13px] font-semibold tracking-wide text-fg">
          {t('boardPanel.title')}
        </span>
        <div data-panel-control>
          <BoardTabs tab={tab} onChange={setTab} />
        </div>
        <div data-panel-control className="ml-auto flex items-center gap-0.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t('boardPanel.more')}
                className="flex size-8 items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={resetPosition}>
                <RotateCcw className="size-3.5" />
                {t('boardPanel.resetPosition')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onClose}>
                <X className="size-3.5" />
                {t('boardPanel.close')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('boardPanel.closeLabel')}
            className="flex size-8 items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <BoardBody tab={tab} />
      </div>

      <div
        onPointerDown={(event) => {
          event.stopPropagation()
          beginDrag(event, 'resize')
        }}
        {...dragHandlers}
        className="group absolute bottom-0 right-0 z-10 flex size-5 cursor-nwse-resize touch-none items-end justify-end p-1"
        aria-hidden
      >
        <span className="size-2 rounded-br-[3px] border-b-2 border-r-2 border-[color-mix(in_srgb,var(--fg)_28%,transparent)] transition group-hover:border-accent" />
      </div>
    </div>
  )
}
