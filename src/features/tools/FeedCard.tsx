import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { FeedRow, SixtyDaily } from '@/lib/sixty'
import { dailyColumnCount, skeletonCount } from './card-fit'
import { useCardViewport } from './card-size'

function Skeleton({ count = 5 }: { count?: number }) {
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

export function DailyBody({
  daily,
  loading,
  error,
  onRetry,
}: {
  daily: SixtyDaily | null
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const { width, height } = useCardViewport()
  const columns = dailyColumnCount(width)
  const compact = height > 0 && height < 330
  const showTip = height === 0 || height >= 170

  if (loading) return <Skeleton count={skeletonCount(height, columns, 15)} />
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
  if (!daily) {
    return (
      <div className="flex h-full min-h-[96px] items-center justify-center text-center text-xs text-fg-subtle">
        暂无数据
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="shrink-0 text-[11px] tracking-wide text-fg-subtle">
        {daily.date} · {daily.day_of_week} · {daily.lunar_date}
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
            <span className="mr-1.5 text-accent">微语</span>
            {daily.tip}
          </p>
        ) : null}
      </div>
    </div>
  )
}
