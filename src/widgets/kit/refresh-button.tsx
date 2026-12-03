import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

export function WidgetRefreshButton({
  onRefresh,
  loading = false,
  label = '刷新内容',
  className,
}: {
  onRefresh: () => void
  loading?: boolean
  label?: string
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onRefresh}
      disabled={loading}
      aria-label={label}
      aria-busy={loading}
      title={label}
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg disabled:cursor-wait disabled:opacity-60',
        className,
      )}
    >
      <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
    </button>
  )
}
