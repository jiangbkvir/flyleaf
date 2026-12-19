import { AlertCircle, Loader2, PackageOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function WidgetLoading({
  label,
  className,
}: {
  label?: string
  className?: string
}) {
  const { t } = useI18n()
  const text = label ?? t('widgets.kit.loading')

  return (
    <div
      className={cn(
        'flex h-full min-h-16 flex-col items-center justify-center gap-2 text-fg-subtle',
        className,
      )}
    >
      <Loader2 className="size-4 animate-spin" />
      <p className="text-[11px]">{text}</p>
    </div>
  )
}

export function WidgetError({
  message,
  onRetry,
  className,
}: {
  message?: string
  onRetry?: () => void
  className?: string
}) {
  const { t } = useI18n()
  const text = message ?? t('widgets.kit.loadFailed')

  return (
    <div
      className={cn(
        'flex h-full min-h-16 flex-col items-center justify-center gap-2 px-3 text-center text-fg-subtle',
        className,
      )}
    >
      <AlertCircle className="size-4 text-red-400" />
      <p className="text-[11px] leading-relaxed">{text}</p>
      {onRetry ? (
        <Button size="sm" variant="ghost" onClick={onRetry}>
          {t('widgets.kit.retry')}
        </Button>
      ) : null}
    </div>
  )
}

export function WidgetEmpty({
  message,
  className,
}: {
  message?: string
  className?: string
}) {
  const { t } = useI18n()
  const text = message ?? t('widgets.kit.empty')

  return (
    <div
      className={cn(
        'flex h-full min-h-16 flex-col items-center justify-center gap-2 text-fg-subtle',
        className,
      )}
    >
      <PackageOpen className="size-4" />
      <p className="text-[11px]">{text}</p>
    </div>
  )
}
