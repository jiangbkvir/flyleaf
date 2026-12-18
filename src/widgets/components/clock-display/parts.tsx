import { cn } from '@/lib/utils'
import { formatClockDisplayDate } from '@/lib/model/widgets/clock-display'

export function ClockDateLabel({
  now,
  compact,
  className,
}: {
  now: Date
  compact: boolean
  className?: string
}) {
  return (
    <p
      className={cn(
        'clock-date-label',
        compact && 'clock-date-label-compact',
        className,
      )}
    >
      {formatClockDisplayDate(now, compact)}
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
