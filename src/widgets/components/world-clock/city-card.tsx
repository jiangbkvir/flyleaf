import { cn } from '@/lib/utils'
import {
  formatTimeParts,
  getZonedTimeParts,
  type FormatTimeOptions,
  type WorldClockCity,
} from '@/lib/model/widgets/world-clock'

type PeriodTranslate = (key: 'status.am' | 'status.pm') => string

export function CityClockCard({
  city,
  now,
  option,
  locale = 'zh-CN',
  translatePeriod,
  dayLabel,
  offsetLabel,
  active = false,
  onClick,
  className,
  wide = false,
}: {
  city: WorldClockCity
  now: Date
  option: FormatTimeOptions
  locale?: string
  translatePeriod?: PeriodTranslate
  dayLabel: string
  offsetLabel: string
  active?: boolean
  onClick: () => void
  className?: string
  wide?: boolean
}) {
  const parts = getZonedTimeParts(now, city.timeZone)
  const time = parts
    ? formatTimeParts(parts, option, locale, translatePeriod)
    : { time: '--:--', period: '' }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-h-[72px] min-w-0 rounded-xl border px-2.5 py-2 text-left transition-colors',
        wide ? 'flex-row items-center gap-4' : 'flex-col justify-between gap-1',
        active ? 'border-accent/35 bg-accent/15' : 'border-transparent bg-tile/35 hover:bg-tile/65',
        className,
      )}
    >
      <span className={cn('flex min-w-0 items-center justify-between gap-1.5', wide && 'flex-1')}>
        <span className="flex min-w-0 items-baseline gap-1">
          <span className="truncate text-[11px] font-medium text-fg">{city.name}</span>
          <span className="truncate text-[8px] text-fg-subtle">{city.country}</span>
        </span>
        <span
          className={cn(
            'shrink-0 rounded-full px-1 py-px text-[8px] tabular-nums',
            active ? 'bg-accent/15 text-accent' : 'text-fg-subtle',
          )}
        >
          {offsetLabel}
        </span>
      </span>
      <span
        className={cn('flex min-w-0 items-baseline gap-1', wide ? 'shrink-0' : 'justify-between')}
      >
        {time.period ? (
          <span className="shrink-0 text-[8px] text-fg-subtle">{time.period}</span>
        ) : null}
        <span
          className={cn(
            'truncate font-mono leading-none tabular-nums text-fg',
            wide ? 'text-[22px]' : 'text-[19px]',
          )}
        >
          {time.time}
        </span>
      </span>
      <span className={cn('truncate text-[9px] text-fg-subtle', wide && 'shrink-0')}>
        {dayLabel}
      </span>
    </button>
  )
}
