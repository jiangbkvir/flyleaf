import type { ReactNode, RefObject } from 'react'
import { GripVertical, Maximize2 } from 'lucide-react'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { DashboardCardMenu, type DashboardCardMenuProps } from './DashboardCardMenu'

interface DashboardCardHeaderProps {
  headerRef: RefObject<HTMLElement | null>
  title: ReactNode
  label: string
  icon: ReactNode
  headerExtra?: ReactNode
  onEnterFullscreen: () => void
  menu: Omit<DashboardCardMenuProps, 'onOpenSettings'>
  onOpenSettings: () => void
}

export function DashboardCardHeader({
  headerRef,
  title,
  label,
  icon,
  headerExtra,
  onEnterFullscreen,
  menu,
  onOpenSettings,
}: DashboardCardHeaderProps) {
  return (
    <header
      ref={headerRef}
      className="drag-handle flex shrink-0 cursor-grab touch-none select-none items-center gap-1.5 border-b border-[var(--line)] px-3 py-2 active:cursor-grabbing"
    >
      <GripVertical className="size-3.5 shrink-0 text-fg-subtle" />
      <span className="shrink-0 text-accent">{icon}</span>
      <div className="min-w-0 flex-1 overflow-hidden text-[13px] font-semibold tracking-wide text-fg">
        {typeof title === 'string' ? <h3 className="truncate">{title}</h3> : title}
      </div>
      <MotionIconButton
        aria-label={`全屏查看${label}`}
        title="全屏查看"
        onClick={onEnterFullscreen}
        effect="pop"
        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-tile hover:text-fg"
        icon={<Maximize2 className="size-3.5" />}
      />
      {headerExtra}
      <DashboardCardMenu {...menu} onOpenSettings={onOpenSettings} />
    </header>
  )
}
