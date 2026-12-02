import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  CopyPlus,
  GripVertical,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Pencil,
  Settings2,
  SplitSquareHorizontal,
  Trash2,
} from 'lucide-react'
import { CardViewportContext, type CardViewport } from '@/widgets/kit/viewport'
import { WidgetErrorBoundary } from '@/widgets/kit/error-boundary'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { toolsRowsHeight } from '@/lib/model/tools/layout'

export function DashboardCard({
  title,
  label,
  icon,
  maxRows,
  fillHeight = false,
  editable = true,
  onDelete,
  onDuplicate,
  onRename,
  onSettings,
  onUngroup,
  resetKey,
  menuExtra,
  headerExtra,
  bodyClassName,
  children,
}: {
  title: ReactNode
  label: string
  icon: ReactNode
  maxRows?: number
  /** 内容型卡片跟随卡片/全屏高度伸展；固定内容卡片仍按 maxRows 截断。 */
  fillHeight?: boolean
  editable?: boolean
  onDelete?: () => void
  onDuplicate?: () => void
  onRename?: () => void
  onSettings?: () => void
  onUngroup?: () => void
  /** 组件实例变化时重置错误边界，例如组合卡片切换子项。 */
  resetKey?: string
  menuExtra?: ReactNode
  headerExtra?: ReactNode
  bodyClassName?: string
  children: ReactNode
}) {
  const headerRef = useRef<HTMLElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const fullscreenBodyRef = useRef<HTMLDivElement>(null)
  const fullscreenContentRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [viewport, setViewport] = useState<CardViewport>({ width: 0, height: 0 })
  const [fullscreen, setFullscreen] = useState(false)
  const [chrome, setChrome] = useState({ header: 0, paddingY: 0 })

  if (!hostRef.current && typeof document !== 'undefined') {
    hostRef.current = document.createElement('div')
    hostRef.current.className = 'flex h-full min-h-0 flex-col'
  }

  const rowsHeight = maxRows ? toolsRowsHeight(maxRows) : null
  const contentMaxHeight =
    rowsHeight === null ? null : Math.max(0, rowsHeight - chrome.header - chrome.paddingY)
  const bodyMaxHeight =
    rowsHeight === null || fillHeight ? undefined : Math.max(0, rowsHeight - chrome.header)

  useLayoutEffect(() => {
    const body = bodyRef.current
    const header = headerRef.current
    if (!body || !header) return
    const measure = () => {
      const nextHeader = header.getBoundingClientRect().height
      const style = window.getComputedStyle(body)
      const nextPaddingY =
        (Number.parseFloat(style.paddingTop) || 0) +
        (Number.parseFloat(style.paddingBottom) || 0)
      setChrome((current) =>
        Math.abs(current.header - nextHeader) < 0.5 &&
        Math.abs(current.paddingY - nextPaddingY) < 0.5
          ? current
          : { header: nextHeader, paddingY: nextPaddingY },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    return () => observer.disconnect()
  }, [bodyClassName])

  useEffect(() => {
    const host = hostRef.current
    const target = fullscreen ? fullscreenContentRef.current : bodyRef.current
    if (!host || !target) return
    target.appendChild(host)
  }, [fullscreen])

  useEffect(() => {
    const element = fullscreen ? fullscreenContentRef.current : bodyRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect
      setViewport((current) =>
        Math.abs(current.width - width) < 1 && Math.abs(current.height - height) < 1
          ? current
          : { width, height },
      )
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [fullscreen])

  useEffect(() => {
    if (!fullscreen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [fullscreen])

  const content = (
    <CardViewportContext.Provider value={viewport}>{children}</CardViewportContext.Provider>
  )

  return (
    <>
      <section className="glass-panel glass-card flex h-full min-h-0 select-none flex-col overflow-hidden rounded-[20px]">
        <header
          ref={headerRef}
          className="drag-handle flex shrink-0 cursor-grab touch-none select-none items-center gap-1.5 border-b border-[var(--line)] px-3 py-2 active:cursor-grabbing"
        >
          <GripVertical className="size-3.5 shrink-0 text-fg-subtle" />
          <span className="shrink-0 text-accent">{icon}</span>
          <div className="min-w-0 flex-1 overflow-hidden text-[13px] font-semibold tracking-wide text-fg">
            {typeof title === 'string' ? <h3 className="truncate">{title}</h3> : title}
          </div>
          <button
            type="button"
            aria-label={`全屏查看${label}`}
            title="全屏查看"
            onClick={() => setFullscreen(true)}
            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg"
          >
            <Maximize2 className="size-3.5" />
          </button>
          {headerExtra}
          {editable && (onDelete || onDuplicate || onRename || onSettings || onUngroup || menuExtra) ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="卡片设置"
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {menuExtra}
                {menuExtra && (onRename || onSettings || onUngroup || onDuplicate || onDelete) ? (
                  <DropdownMenuSeparator />
                ) : null}
                {onSettings ? (
                  <DropdownMenuItem onSelect={onSettings}>
                    <Settings2 className="size-3.5" />
                    组件设置
                  </DropdownMenuItem>
                ) : null}
                {onRename ? (
                  <DropdownMenuItem onSelect={onRename}>
                    <Pencil className="size-3.5" />
                    重命名卡片
                  </DropdownMenuItem>
                ) : null}
                {onUngroup ? (
                  <DropdownMenuItem onSelect={onUngroup}>
                    <SplitSquareHorizontal className="size-3.5" />
                    从组合中移出
                  </DropdownMenuItem>
                ) : null}
                {onDuplicate ? (
                  <DropdownMenuItem onSelect={onDuplicate}>
                    <CopyPlus className="size-3.5" />
                    复制卡片
                  </DropdownMenuItem>
                ) : null}
                {onDelete ? (
                  <DropdownMenuItem
                    onSelect={onDelete}
                    className="text-red-500 focus:text-red-500"
                  >
                    <Trash2 className="size-3.5" />
                    删除卡片
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </header>
        <div
          ref={bodyRef}
          style={bodyMaxHeight === undefined ? undefined : { maxHeight: bodyMaxHeight }}
          className={cn(
            'dashboard-card-body no-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5',
            bodyClassName,
          )}
        >
          {hostRef.current ? (
            <WidgetErrorBoundary resetKey={resetKey}>
              {createPortal(content, hostRef.current)}
            </WidgetErrorBoundary>
          ) : null}
        </div>
      </section>

      {fullscreen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="animate-fade-in fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-3 backdrop-blur-[6px]"
              role="dialog"
              aria-modal="true"
              aria-label={`${label} 全屏查看`}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setFullscreen(false)
              }}
            >
              <section className="glass-panel glass-card animate-dialog-in flex h-[calc(100svh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-[1280px] select-none flex-col overflow-hidden rounded-[24px]">
                <header className="flex shrink-0 items-center gap-2 border-b border-[var(--line)] px-4 py-3 sm:px-5">
                  <span className="shrink-0 text-accent">{icon}</span>
                  <div className="min-w-0 flex-1 overflow-hidden text-sm font-semibold tracking-wide text-fg">
                    {typeof title === 'string' ? (
                      <h3 className="truncate">{title}</h3>
                    ) : (
                      <div className="truncate">{label}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="退出全屏"
                    title="退出全屏"
                    onClick={() => setFullscreen(false)}
                    className="flex size-8 shrink-0 items-center justify-center rounded-xl text-fg-subtle transition hover:bg-tile hover:text-fg"
                  >
                    <Minimize2 className="size-4" />
                  </button>
                </header>
                <div
                  ref={fullscreenBodyRef}
                  className={cn(
                    'dashboard-card-body no-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-6',
                    bodyClassName,
                  )}
                >
                  <div
                    ref={fullscreenContentRef}
                    className="w-full"
                    style={{
                      height:
                        contentMaxHeight === null || fillHeight
                          ? '100%'
                          : contentMaxHeight,
                    }}
                  />
                </div>
              </section>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
