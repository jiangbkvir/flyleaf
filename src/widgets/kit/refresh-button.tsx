import { RefreshCw } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function WidgetRefreshButton({
  onRefresh,
  loading = false,
  label,
  className,
}: {
  onRefresh: () => void
  loading?: boolean
  label?: string
  className?: string
}) {
  const { t } = useI18n()
  const text = label ?? t('widgets.kit.refresh')

  return (
    <button
      type="button"
      onClick={onRefresh}
      disabled={loading}
      aria-label={text}
      aria-busy={loading}
      title={text}
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg disabled:cursor-wait disabled:opacity-60',
        className,
      )}
    >
      <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
    </button>
  )
}
