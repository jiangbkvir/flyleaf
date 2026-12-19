import { useMemo } from 'react'
import { CalendarDays, RefreshCw, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { MessageTranslator } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import {
  formatHolidayRange,
  holidayNameKey,
  mergeHolidayYears,
  upcomingHolidays,
} from '@/lib/model/widgets/holiday'
import type { SupportedLocale } from '@/types'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useHolidayCalendar } from './use-holidays'

function holidayLabel(name: string, translate: MessageTranslator) {
  const key = holidayNameKey(name)
  return key ? translate(`widgets.holiday.names.${key}`) : name
}

export function HolidayCalendarBody({
  translate: t,
  locale,
}: {
  translate: MessageTranslator
  locale: SupportedLocale
}) {
  const { height } = useCardViewport()
  const { years, loading, error, retry } = useHolidayCalendar(t)
  const periods = useMemo(() => mergeHolidayYears(years), [years])
  const occurrences = useMemo(
    () => upcomingHolidays(periods, new Date(), 99),
    [periods],
  )

  const tiny = height > 0 && height < 150
  const compact = height > 0 && height < 300
  const current = occurrences[0]
  const following = occurrences.slice(1, tiny ? 1 : compact ? 3 : 5)
  const ongoing = current?.status === 'ongoing'
  const bigValue = current
    ? ongoing
      ? current.daysRemaining
      : current.daysUntilStart
    : 0

  if (loading && occurrences.length === 0) {
    return (
      <div className="flex h-full animate-pulse flex-col gap-2">
        <div className="h-[86px] shrink-0 rounded-xl bg-tile/70" />
        <div className="mt-1 h-3 w-16 shrink-0 rounded bg-tile" />
        <div className="space-y-1.5">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-8 rounded-lg bg-tile/50" />
          ))}
        </div>
      </div>
    )
  }

  if (error && occurrences.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
        <TriangleAlert className="size-5 text-amber-500" />
        <p className="text-[11px] text-fg-muted">{t('widgets.holiday.loadFailed')}</p>
        <Button variant="ghost" size="sm" onClick={retry}>
          <RefreshCw className="size-3.5" />
          {t('widgets.holiday.retry')}
        </Button>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
        <CalendarDays className="size-5 text-fg-subtle" />
        <p className="text-[11px] text-fg-muted">{t('widgets.holiday.empty')}</p>
        <Button variant="ghost" size="sm" onClick={retry} disabled={loading}>
          <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
          {t('widgets.holiday.refresh')}
        </Button>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col',
        tiny && 'justify-center',
      )}
    >
      <div
        className={cn(
          'shrink-0 rounded-xl bg-tile/55',
          tiny ? 'px-2.5 py-1.5' : compact ? 'px-3 py-2.5' : 'px-3 py-3',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] text-fg-subtle">
              {ongoing ? t('widgets.holiday.current') : t('widgets.holiday.next')}
            </p>
            <p
              className={cn(
                'mt-0.5 truncate font-medium text-fg',
                tiny ? 'text-[13px]' : 'text-[15px]',
              )}
            >
              {holidayLabel(current.name, t)}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-fg-subtle">
              {formatHolidayRange(current, locale)}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[10px] text-fg-subtle">
              {ongoing
                ? current.daysRemaining === current.days
                  ? t('widgets.holiday.totalDays')
                  : t('widgets.holiday.daysLeft')
                : t('widgets.holiday.untilStart')}
            </p>
            <p className="mt-0.5 leading-none">
              <span
                className={cn(
                  'font-light tabular-nums text-accent',
                  tiny ? 'text-2xl' : 'text-3xl',
                )}
              >
                {bigValue}
              </span>
              <span className="ml-1 text-[10px] text-fg-subtle">
                {t('widgets.holiday.day')}
              </span>
            </p>
          </div>
        </div>
        <div
          className={cn(
            'mt-1.5 flex items-center gap-1.5 text-[10px] text-fg-subtle',
            (tiny || compact) && 'hidden',
          )}
        >
          <span className="shrink-0 rounded-full bg-accent/10 px-1.5 py-0.5 text-accent">
            {t('widgets.holiday.daysHoliday', { count: current.days })}
          </span>
          <span className="truncate">
            {ongoing
              ? t('widgets.holiday.ongoing')
              : current.daysUntilStart === 1
                ? t('widgets.holiday.startsTomorrow')
                : t('widgets.holiday.startsIn', { count: current.daysUntilStart })}
          </span>
        </div>
      </div>

      {!tiny ? (
        <>
          <div className="mt-2 flex shrink-0 items-center justify-between text-[10px] text-fg-subtle">
            <span>{t('widgets.holiday.upcoming')}</span>
            <div className="flex items-center gap-1">
              <span>
                {t('widgets.holiday.totalHolidays', { count: occurrences.length })}
              </span>
              <WidgetRefreshButton
                onRefresh={retry}
                loading={loading}
                label={t('widgets.holiday.refreshLabel')}
                className="size-5"
              />
            </div>
          </div>
          {following.length > 0 ? (
            <ul className="no-scrollbar mt-0.5 min-h-0 flex-1 overflow-y-auto">
              {following.map((holiday) => (
                <li
                  key={`${holiday.name}-${holiday.startDate}`}
                  className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-tile/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] text-fg">
                      {holidayLabel(holiday.name, t)}
                    </p>
                    <p className="truncate text-[9.5px] text-fg-subtle">
                      {t('widgets.holiday.rangeDays', {
                        range: formatHolidayRange(holiday, locale),
                        count: holiday.days,
                      })}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-sm font-light tabular-nums text-fg">
                      {holiday.daysUntilStart}
                    </span>
                    <span className="ml-0.5 text-[9px] text-fg-subtle">
                      {t('widgets.holiday.daysAfter')}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-1 items-center justify-center text-[10px] text-fg-subtle">
              {t('widgets.holiday.noMore')}
            </div>
          )}
        </>
      ) : (
        <div className="flex-1" />
      )}

      {!tiny && !compact ? (
        <a
          href="https://github.com/NateScarlet/holiday-cn"
          target="_blank"
          rel="noreferrer"
          className="shrink-0 pt-1 text-right text-[9px] text-fg-subtle/80 transition hover:text-fg-subtle"
        >
          {t('widgets.holiday.source')}
        </a>
      ) : null}
    </div>
  )
}
