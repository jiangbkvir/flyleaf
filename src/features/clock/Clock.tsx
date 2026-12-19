import { useClock } from '@/lib/ui/use-clock'
import { useApp } from '@/store/app-store'
import { formatClockDate } from '@/lib/format/date-format'
import {
  formatLunarDate,
  getLunarDateParts,
} from '@/lib/model/widgets/lunar'
import { cn } from '@/lib/utils'
import { useI18n, type MessageTranslator } from '@/lib/i18n'

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function Clock({
  className,
  dense = false,
}: {
  className?: string
  dense?: boolean
}) {
  const { settings, updateLayout } = useApp()
  const { t, locale } = useI18n()
  const translate: MessageTranslator = (key, params) =>
    t(key as Parameters<typeof t>[0], params)
  const { clock } = settings
  const now = useClock(clock.showTime && clock.showSeconds)

  if (!clock.showTime && !clock.showDate) return null

  const hour24 = now.getHours()
  const hour = clock.hour12 ? hour24 % 12 || 12 : hour24
  const period = hour24 < 12 ? t('clock.am') : t('clock.pm')
  const time = clock.showSeconds
    ? `${pad(hour)}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
    : `${pad(hour)}:${pad(now.getMinutes())}`

  const dateText = formatClockDate(now, clock.dateFormat, locale)
  const weekdayText = clock.showWeekday
    ? t((['clock.sunday', 'clock.monday', 'clock.tuesday', 'clock.wednesday', 'clock.thursday', 'clock.friday', 'clock.saturday'][now.getDay()]) as Parameters<typeof t>[0])
    : ''
  const lunarParts = clock.showLunar === false ? null : getLunarDateParts(now)
  const lunarText = lunarParts
    ? formatLunarDate(lunarParts, locale, translate, {
        named: 'clock.lunarDateNamed',
        numeric: 'clock.lunarDateNumeric',
      })
    : ''
  const card = (clock.template ?? 'card') === 'card'

  return (
    <div
      className={cn(
        'flex flex-col items-center text-center text-fg',
        card && 'clock-card w-full max-w-[420px]',
        card && (dense ? 'px-6 py-4' : 'px-7 py-5'),
        className,
      )}
    >
      {clock.showTime ? (
        <div className="flex items-start justify-center gap-2">
          {clock.hour12 ? (
            <span className="mt-3 text-sm font-medium text-fg-muted md:mt-5 md:text-base">
              {period}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => updateLayout({ showNavOnHome: !settings.layout.showNavOnHome })}
            className="flex cursor-pointer rounded-2xl leading-none transition-opacity duration-200 hover:opacity-80 active:opacity-65 focus-visible:outline-none"
            title={t('clock.toggleNavTitle')}
            aria-label={t('clock.toggleNavLabel')}
          >
            <time
              className={cn(
                'tabular text-shadow-strong animate-enter font-[350] leading-none tracking-[-0.035em]',
                dense
                  ? 'text-[44px] sm:text-[54px] md:text-[62px] lg:text-[70px]'
                  : 'text-[44px] sm:text-[54px] md:text-[64px] lg:text-[72px]',
              )}
              dateTime={now.toISOString()}
              style={{ animationDelay: '70ms' }}
            >
              {time}
            </time>
          </button>
        </div>
      ) : null}
      {clock.showDate ? (
        <div
          className={cn(
            'animate-enter flex flex-col items-center',
            dense ? 'mt-2.5' : 'mt-4',
          )}
          style={{ animationDelay: '170ms' }}
        >
          <p className="text-shadow-soft text-[13px] font-medium tracking-[0.14em] text-fg-muted md:text-sm">
            {[dateText, weekdayText].filter(Boolean).join(' ')}
          </p>
          {lunarText ? (
            <p
              className={cn(
                'text-shadow-soft font-medium tracking-[0.14em] text-fg-muted opacity-80',
                dense ? 'mt-1 text-[12px]' : 'mt-1.5 text-[13px]',
              )}
            >
              {lunarText}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
