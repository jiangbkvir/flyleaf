import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function SettingsField({
  label,
  description,
  htmlFor,
  children,
  className,
}: {
  label: string
  description?: ReactNode
  htmlFor?: string
  children: ReactNode
  className?: string
}) {
  const labelClassName = 'block text-[13px] font-medium leading-5 text-fg'

  return (
    <div className={cn('space-y-2 px-3.5 py-3', className)}>
      <div>
        {htmlFor ? (
          <label htmlFor={htmlFor} className={labelClassName}>
            {label}
          </label>
        ) : (
          <div className={labelClassName}>{label}</div>
        )}
        {description ? (
          <div
            className="mt-0.5 text-[11px] leading-relaxed text-fg-subtle"
          >
            {description}
          </div>
        ) : null}
      </div>
      {children}
    </div>
  )
}
