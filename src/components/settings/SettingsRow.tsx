import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SettingsRow({
  label,
  description,
  children,
  className,
}: {
  label: ReactNode
  description?: string
  children?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex min-h-11 items-center justify-between gap-4 px-3.5 py-3',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium leading-5 text-fg">{label}</p>
        {description ? (
          <p className="mt-0.5 text-[11px] leading-relaxed text-fg-subtle">{description}</p>
        ) : null}
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  )
}

export function SettingsActionRow({
  icon,
  label,
  description,
  onClick,
  href,
  external = false,
  disabled = false,
  tone = 'default',
  className,
  'aria-label': ariaLabel,
}: {
  icon?: ReactNode
  label: string
  description?: string
  onClick?: () => void
  href?: string
  external?: boolean
  disabled?: boolean
  tone?: 'default' | 'danger'
  className?: string
  'aria-label'?: string
}) {
  const danger = tone === 'danger'
  const styles = cn(
    'group flex min-h-11 w-full items-center gap-3 px-3.5 py-3 text-left transition-[background-color,color] duration-200',
    danger ? 'hover:bg-red-500/[0.045]' : 'hover:bg-tile/50',
    disabled && 'pointer-events-none opacity-45',
    className,
  )
  const content = (
    <>
      {icon ? (
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-tile transition-colors duration-200 [&_svg]:size-4',
            danger
              ? 'text-red-500 group-hover:bg-red-500/15'
              : 'text-fg-muted group-hover:text-accent',
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block text-[13px] font-medium leading-5',
            danger ? 'text-red-500' : 'text-fg group-hover:text-accent',
          )}
        >
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 block text-[11px] leading-relaxed text-fg-subtle">
            {description}
          </span>
        ) : null}
      </span>
      <ChevronRight
        className={cn(
          'size-4 shrink-0 transition-[color,transform] duration-200 group-hover:translate-x-0.5',
          danger ? 'text-red-500/70' : 'text-fg-subtle group-hover:text-accent',
        )}
        aria-hidden="true"
      />
    </>
  )

  if (href) {
    if (disabled) {
      return (
        <span className={styles} aria-disabled="true">
          {content}
        </span>
      )
    }

    return (
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noreferrer noopener' : undefined}
        className={styles}
        aria-label={ariaLabel}
        onClick={onClick}
      >
        {content}
      </a>
    )
  }

  return (
    <button
      type="button"
      className={styles}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {content}
    </button>
  )
}
