import type { ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Minimize2 } from 'lucide-react'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import type { WidgetFullscreenPresentation } from '@/widgets/types'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'

interface DashboardFullscreenProps {
  presentation: WidgetFullscreenPresentation
  label: string
  title: ReactNode
  icon: ReactNode
  bodyClassName?: string
  contentMaxHeight: number | null
  fillHeight: boolean
  contentRef: RefObject<HTMLDivElement | null>
  onClose: () => void
  onExit: () => void
}

export function DashboardFullscreen({
  presentation,
  label,
  title,
  icon,
  bodyClassName,
  contentMaxHeight,
  fillHeight,
  contentRef,
  onClose,
  onExit,
}: DashboardFullscreenProps) {
  const { t } = useI18n()
  const immersive = presentation === 'immersive'

  return createPortal(
    <div
      className={cn(
        'animate-fade-in fixed inset-0 z-[70] flex items-center justify-center',
        immersive ? 'bg-transparent p-0' : 'bg-black/45 p-3 backdrop-blur-[6px]',
      )}
      role="dialog"
      aria-modal="true"
      aria-label={t('widgets.frame.fullscreenLabel', { label })}
      data-fullscreen-presentation={presentation}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className={cn(
          'animate-dialog-in flex select-none flex-col overflow-hidden',
          immersive
            ? 'h-svh w-screen bg-transparent'
            : 'glass-panel glass-card h-[calc(100svh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-[1280px] rounded-[24px]',
        )}
      >
        {immersive ? null : (
          <header className="flex shrink-0 items-center gap-2 border-b border-[var(--line)] px-4 py-3 sm:px-5">
            <span className="shrink-0 text-accent">{icon}</span>
            <div className="min-w-0 flex-1 overflow-hidden text-sm font-semibold tracking-wide text-fg">
              {typeof title === 'string' ? (
                <h3 className="truncate">{title}</h3>
              ) : (
                <div className="truncate">{label}</div>
              )}
            </div>
            <MotionIconButton
              aria-label={t('widgets.frame.exitFullscreen')}
              title={t('widgets.frame.exitFullscreen')}
              onClick={onExit}
              effect="pop"
              className="flex size-8 shrink-0 items-center justify-center rounded-xl text-fg-subtle transition-colors hover:bg-tile hover:text-fg"
              icon={<Minimize2 className="size-4" />}
            />
          </header>
        )}
        <div
          className={cn(
            'dashboard-card-body no-scrollbar min-h-0 flex-1',
            immersive ? 'overflow-hidden p-0' : 'overflow-y-auto p-4 sm:p-6',
            bodyClassName,
          )}
        >
          <div
            ref={contentRef}
            className={cn('w-full', immersive && 'h-full')}
            style={{
              height:
                immersive || contentMaxHeight === null || fillHeight
                  ? '100%'
                  : contentMaxHeight,
            }}
          />
        </div>
      </section>
    </div>,
    document.body,
  )
}
