import { cn } from '@/lib/utils'
import { useWidgetI18n } from '@/lib/i18n'
import { formatClockDisplayDate } from '@/lib/model/widgets/clock-display'
import type clockDisplayMessages from './i18n/zh-CN'

export function ClockDateLabel({
  now,
  compact,
  className,
}: {
  now: Date
  compact: boolean
  className?: string
}) {
  const { locale, t } = useWidgetI18n<typeof clockDisplayMessages>('clock-display')
  return (
    <p
      className={cn(
        'clock-date-label',
        compact && 'clock-date-label-compact',
        className,
      )}
    >
      {formatClockDisplayDate(now, compact, locale, t)}
    </p>
  )
}

export function ClockPeriod({
  period,
  className,
}: {
  period: string
  className?: string
}) {
  if (!period) return null
  return <span className={cn('clock-period', className)}>{period}</span>
}

export function ClockSeconds({
  value,
  className,
}: {
  value: string
  className?: string
}) {
  return (
    <span className={cn('clock-seconds', className)} aria-hidden="true">
      <span className="clock-seconds-colon">:</span>
      <span className="clock-seconds-value clock-digits">{value}</span>
    </span>
  )
}
