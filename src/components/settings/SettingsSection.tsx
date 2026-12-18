import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export { SettingsActionRow, SettingsRow } from './SettingsRow'
export { SettingsField } from './SettingsField'
export { SettingsNotice } from './SettingsNotice'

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
          <p className="mt-1 text-[11px] leading-relaxed text-fg-subtle">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

export function SettingsCard({
  children,
  className,
  padded = false,
}: {
  children: ReactNode
  className?: string
  padded?: boolean
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-[var(--line)] bg-[color-mix(in_srgb,var(--panel)_58%,transparent)]',
        padded && 'p-3.5',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function SettingsRowList({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={cn('divide-y divide-[var(--line)]', className)}>{children}</div>
}
