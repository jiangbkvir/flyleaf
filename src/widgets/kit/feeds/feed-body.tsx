import type { ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { MessageTranslator } from '@/lib/i18n'
import { SIXTY_FEEDS, type FeedRow, type SixtyFeed } from '@/lib/api/sixty'
import { skeletonCount } from '@/widgets/kit/fit'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useSixtyFeed } from '@/widgets/kit/use-sixty-feed'

export function Skeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-2.5 py-1">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="h-4 animate-pulse rounded-lg bg-tile"
          style={{ width: `${90 - index * 12}%` }}
        />
      ))}
    </div>
  )
}

export function FeedBody({
  rows,
  loading,
  refreshing,
  error,
  onRefresh,
  onRetry,
  emptyText,
  maxItems,
  translate,
}: {
  rows: FeedRow[]
  loading: boolean
  refreshing: boolean
  error: boolean
  onRefresh: () => void
  onRetry: () => void
  emptyText?: string
  maxItems?: number
  translate: MessageTranslator
}) {
  const t = translate
  const { height } = useCardViewport()
  const limit = maxItems ?? Number.POSITIVE_INFINITY
  const dense = height > 0 && height < 170
  const busy = loading || refreshing
  const resolvedEmptyText = emptyText ?? t('widgets.feeds.empty')

  let content: ReactNode

  if (loading && rows.length === 0) {
    content = <Skeleton count={skeletonCount(height)} />
  } else if (error && rows.length === 0) {
    content = (
      <div className="flex h-full min-h-[96px] flex-col items-center justify-center gap-2 text-center">
        <p className="text-xs text-fg-subtle">{t('widgets.feeds.loadFailed')}</p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('widgets.feeds.retry')}
        </Button>
      </div>
    )
  } else {
    const visible = rows.slice(0, limit)
    content =
      visible.length === 0 ? (
        <div className="flex h-full min-h-[96px] items-center justify-center text-center text-xs text-fg-subtle">
          {resolvedEmptyText}
        </div>
      ) : (
        <ol className="no-scrollbar flex h-full min-h-0 flex-col justify-between gap-0.5 overflow-y-auto">
          {visible.map((row, index) => (
            <li
              key={row.id}
              className="animate-list-in shrink-0"
              style={{ animationDelay: `${Math.min(index * 36, 430)}ms` }}
            >
              <a
                href={row.link || undefined}
                target={row.link ? '_blank' : undefined}
                rel={row.link ? 'noreferrer noopener' : undefined}
                className={cn(
                  'group flex items-center gap-2.5 rounded-xl px-2 transition-colors duration-200',
                  dense ? 'py-1' : 'py-1.5',
                  row.link ? 'hover:bg-tile/70' : 'cursor-default',
                )}
              >
                <span
                  className={cn(
                    'w-5 shrink-0 text-center text-[11px] tabular-nums',
                    index < 3 ? 'font-semibold text-accent' : 'text-fg-subtle',
                  )}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12.5px] text-fg">{row.title}</span>
                {row.meta ? (
                  <span className="shrink-0 text-[10px] tabular-nums text-fg-subtle">{row.meta}</span>
                ) : null}
                {row.link ? (
                  <ExternalLink className="size-3 shrink-0 text-fg-subtle opacity-0 transition group-hover:opacity-100" />
                ) : null}
              </a>
            </li>
          ))}
        </ol>
      )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-6 shrink-0 items-center justify-end">
        <WidgetRefreshButton
          onRefresh={onRefresh}
          loading={busy}
          label={t('widgets.feeds.refresh')}
        />
      </div>
      <div className="min-h-0 flex-1">{content}</div>
    </div>
  )
}

export function FeedWidgetBody({
  feed,
  translate,
}: {
  feed: SixtyFeed
  translate: MessageTranslator
}) {
  const t = translate
  const { loading, refreshing, error, data, retry } = useSixtyFeed(feed, t)
  return (
    <FeedBody
      rows={data.rows}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={retry}
      onRetry={retry}
      maxItems={feed.kind === 'hot' ? 10 : 12}
      translate={t}
    />
  )
}

export function FeedWidgetBodyById({
  feedId,
  translate,
}: {
  feedId: string
  translate: MessageTranslator
}) {
  const feed = SIXTY_FEEDS.find((item) => item.id === feedId)
  if (!feed) return null
  return <FeedWidgetBody feed={feed} translate={translate} />
}
