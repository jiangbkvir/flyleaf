import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function SettingsNotice({
  children,
  icon,
  className,
}: {
  children: ReactNode
  icon?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-xl bg-tile/50 px-3 py-2.5 text-[11px] leading-relaxed text-fg-muted',
        className,
      )}
    >
      {icon ? (
        <span className="mt-0.5 shrink-0 text-fg-subtle" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
