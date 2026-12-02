import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { type FeedRow, type SixtyFeed } from '@/lib/api/sixty'
import { skeletonCount } from '@/widgets/kit/fit'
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
  error,
  onRetry,
  emptyText = '暂无数据',
  maxItems,
}: {
  rows: FeedRow[]
  loading: boolean
  error: boolean
  onRetry: () => void
  emptyText?: string
  maxItems?: number
}) {
  const { height } = useCardViewport()
  const limit = maxItems ?? Number.POSITIVE_INFINITY
  const dense = height > 0 && height < 170

  if (loading) return <Skeleton count={skeletonCount(height)} />
  if (error) {
    return (
      <div className="flex h-full min-h-[96px] flex-col items-center justify-center gap-2 text-center">
        <p className="text-xs text-fg-subtle">加载失败，请稍后重试</p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          重试
        </Button>
      </div>
    )
  }
  const visible = rows.slice(0, limit)
  if (visible.length === 0) {
    return (
      <div className="flex h-full min-h-[96px] items-center justify-center text-center text-xs text-fg-subtle">
        {emptyText}
      </div>
    )
  }
  return (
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

export function FeedWidgetBody({ feed }: { feed: SixtyFeed }) {
  const { loading, error, data, retry } = useSixtyFeed(feed)
  return (
    <FeedBody
      rows={data.rows}
      loading={loading}
      error={error}
      onRetry={retry}
      maxItems={feed.kind === 'hot' ? 10 : 12}
    />
  )
}
