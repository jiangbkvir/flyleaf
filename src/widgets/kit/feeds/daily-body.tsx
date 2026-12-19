import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { MessageTranslator } from '@/lib/i18n'
import { SIXTY_FEEDS, type SixtyDaily } from '@/lib/api/sixty'
import { dailyColumnCount, skeletonCount } from '@/widgets/kit/fit'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useSixtyFeed } from '@/widgets/kit/use-sixty-feed'
import { useWidgetText } from '@/widgets/kit/use-widget-text'
import { useI18n } from '@/lib/i18n'
import type { SupportedLocale } from '@/types'
import { formatDailyDate } from './daily-date'
import { Skeleton } from './feed-body'

export function DailyBody({
  daily,
  loading,
  refreshing,
  error,
  onRefresh,
  onRetry,
  translate,
  locale,
}: {
  daily: SixtyDaily | null
  loading: boolean
  refreshing: boolean
  error: boolean
  onRefresh: () => void
  onRetry: () => void
  translate: MessageTranslator
  locale: SupportedLocale
}) {
  const t = translate
  const { width, height } = useCardViewport()
  const columns = dailyColumnCount(width)
  const compact = height > 0 && height < 330
  const showTip = height === 0 || height >= 170
  const busy = loading || refreshing

  let content: ReactNode

  if (loading && !daily) {
    content = <Skeleton count={skeletonCount(height, columns, 15)} />
  } else if (error && !daily) {
    content = (
      <div className="flex h-full min-h-[96px] flex-col items-center justify-center gap-2 text-center">
        <p className="text-xs text-fg-subtle">{t('widgets.feeds.loadFailed')}</p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('widgets.feeds.retry')}
        </Button>
      </div>
    )
  } else if (!daily) {
    content = (
      <div className="flex h-full min-h-[96px] items-center justify-center text-center text-xs text-fg-subtle">
        {t('widgets.feeds.empty')}
      </div>
    )
  } else {
    content = (
      <div className="flex h-full min-h-0 flex-col">
        <p className="shrink-0 text-[11px] tracking-wide text-fg-subtle">
          {formatDailyDate(daily, locale, t)}
        </p>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
          <ol
            className={cn(
              'grid',
              compact ? 'mt-2 gap-x-4 gap-y-1.5' : 'mt-3 gap-x-6 gap-y-2',
            )}
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {daily.news.map((item, index) => (
              <li key={`${index}-${item.title}`} className="min-w-0">
                <a
                  href={item.link || undefined}
                  target={item.link ? '_blank' : undefined}
                  rel={item.link ? 'noreferrer noopener' : undefined}
                  title={item.title}
                  className="group flex gap-2.5"
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[10px] font-semibold text-accent">
                    {index + 1}
                  </span>
                  <span
                    className={cn(
                      'min-w-0 flex-1 text-fg',
                      compact
                        ? 'truncate text-[12.5px] leading-snug'
                        : 'line-clamp-2 text-[13px] leading-relaxed',
                      item.link && 'transition group-hover:text-accent',
                    )}
                  >
                    {item.title}
                  </span>
                </a>
              </li>
            ))}
          </ol>
          {daily.tip && showTip ? (
            <p className="mt-3 border-t border-[var(--line)] pt-3 text-[12.5px] leading-relaxed text-fg-muted">
              <span className="mr-1.5 text-accent">{t('widgets.feeds.quoteLabel')}</span>
              {daily.tip}
            </p>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-6 shrink-0 items-center justify-end">
        <WidgetRefreshButton
          onRefresh={onRefresh}
          loading={busy}
          label={t('widgets.feeds.refreshDaily')}
        />
      </div>
      <div className="min-h-0 flex-1">{content}</div>
    </div>
  )
}

export function DailyWidgetBody({ widgetId = '60s' }: { widgetId?: string }) {
  const t = useWidgetText(widgetId)
  const { locale } = useI18n()
  const { loading, refreshing, error, data, retry } = useSixtyFeed(
    SIXTY_FEEDS[0],
    t,
  )
  return (
    <DailyBody
      daily={data.daily ?? null}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={retry}
      onRetry={retry}
      translate={t}
      locale={locale}
    />
  )
}
