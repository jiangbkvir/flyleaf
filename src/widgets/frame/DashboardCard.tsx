import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { CardViewportContext, type CardViewport } from '@/widgets/kit/viewport'
import { WidgetErrorBoundary } from '@/widgets/kit/error-boundary'
import { WidgetFullscreenContext } from '@/widgets/kit/fullscreen'
import { WidgetActionsContext } from '@/widgets/kit/actions'
import type { WidgetFullscreenPresentation } from '@/widgets/types'
import { cn } from '@/lib/utils'
import { toolsRowsHeight } from '@/lib/model/tools/layout'
import { DashboardCardHeader } from './DashboardCardHeader'
import { DashboardCardInlineSettings } from './DashboardCardInlineSettings'
import { DashboardFullscreen } from './DashboardFullscreen'
import { useDashboardCardFullscreen } from './use-dashboard-card-fullscreen'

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
  inlineSettings,
  fullscreenPresentation = 'card',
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
  /** 在组件内容下方展开的设置内容；提供后组件可通过 useWidgetActions() 打开。 */
  inlineSettings?: ReactNode
  fullscreenPresentation?: WidgetFullscreenPresentation
  children: ReactNode
}) {
  const headerRef = useRef<HTMLElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const fullscreenContentRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [viewport, setViewport] = useState<CardViewport>({ width: 0, height: 0 })
  const [inlineSettingsOpen, setInlineSettingsOpen] = useState(false)
  const [chrome, setChrome] = useState({ header: 0, paddingY: 0 })
  const immersive = fullscreenPresentation === 'immersive'
  const hasInlineSettings = inlineSettings !== undefined && inlineSettings !== null

  const closeInlineSettings = useCallback(() => setInlineSettingsOpen(false), [])
  const openInlineSettings = useCallback(() => {
    if (hasInlineSettings) setInlineSettingsOpen(true)
  }, [hasInlineSettings])

  const { fullscreen, enterFullscreen, leaveFullscreen, exitFullscreen } =
    useDashboardCardFullscreen({
      immersive,
      onEnter: closeInlineSettings,
    })

  useEffect(() => {
    closeInlineSettings()
  }, [closeInlineSettings, resetKey])

  useEffect(() => {
    if (!hasInlineSettings || fullscreen) setInlineSettingsOpen(false)
  }, [fullscreen, hasInlineSettings])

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

  const fullscreenContext = useMemo(
    () => ({
      isFullscreen: fullscreen,
      presentation: fullscreenPresentation,
      enterFullscreen,
      exitFullscreen,
    }),
    [enterFullscreen, exitFullscreen, fullscreen, fullscreenPresentation],
  )
  const openSettingsDialog = useCallback(() => {
    closeInlineSettings()
    onSettings?.()
  }, [closeInlineSettings, onSettings])
  const actionsContext = useMemo(
    () => ({
      openSettings: onSettings ? openSettingsDialog : undefined,
      openInlineSettings: hasInlineSettings ? openInlineSettings : undefined,
      closeInlineSettings: hasInlineSettings ? closeInlineSettings : undefined,
      inlineSettingsOpen: hasInlineSettings ? inlineSettingsOpen : false,
    }),
    [
      closeInlineSettings,
      hasInlineSettings,
      inlineSettingsOpen,
      onSettings,
      openInlineSettings,
      openSettingsDialog,
    ],
  )

  const content = (
    <WidgetActionsContext.Provider value={actionsContext}>
      <WidgetFullscreenContext.Provider value={fullscreenContext}>
        <CardViewportContext.Provider value={viewport}>{children}</CardViewportContext.Provider>
      </WidgetFullscreenContext.Provider>
    </WidgetActionsContext.Provider>
  )

  return (
    <>
      <section className="glass-panel glass-card flex h-full min-h-0 select-none flex-col overflow-hidden rounded-[20px]">
        <DashboardCardHeader
          headerRef={headerRef}
          title={title}
          label={label}
          icon={icon}
          headerExtra={headerExtra}
          onEnterFullscreen={enterFullscreen}
          menu={{
            editable,
            menuExtra,
            onDelete,
            onDuplicate,
            onRename,
            onSettings,
            onUngroup,
          }}
          onOpenSettings={openSettingsDialog}
        />
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            ref={bodyRef}
            style={bodyMaxHeight === undefined ? undefined : { maxHeight: bodyMaxHeight }}
            data-inline-settings-open={inlineSettingsOpen ? 'true' : undefined}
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
          {hasInlineSettings && inlineSettingsOpen ? (
            <DashboardCardInlineSettings label={label} onClose={closeInlineSettings}>
              {inlineSettings}
            </DashboardCardInlineSettings>
          ) : null}
        </div>
      </section>

      {fullscreen && typeof document !== 'undefined' ? (
        <DashboardFullscreen
          presentation={fullscreenPresentation}
          label={label}
          title={title}
          icon={icon}
          bodyClassName={bodyClassName}
          contentMaxHeight={contentMaxHeight}
          fillHeight={fillHeight}
          contentRef={fullscreenContentRef}
          onClose={leaveFullscreen}
          onExit={exitFullscreen}
        />
      ) : null}
    </>
  )
}
