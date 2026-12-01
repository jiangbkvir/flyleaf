import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function SettingsSection({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('space-y-3', className)}>
      <div>
        <h3 className="text-[13px] font-semibold tracking-wide text-fg">{title}</h3>
        {description ? (
          <p className="mt-0.5 text-[11px] leading-relaxed text-fg-subtle">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

export function SettingsRow({
  label,
  description,
  children,
  className,
}: {
  label: string
  description?: string
  children?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex min-h-11 items-center justify-between gap-4 rounded-xl px-1 py-1.5',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-fg">{label}</p>
        {description ? <p className="text-[11px] text-fg-subtle">{description}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}
