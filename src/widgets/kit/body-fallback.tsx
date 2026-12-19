import { useI18n } from '@/lib/i18n'

export function WidgetBodyFallback() {
  const { t } = useI18n()
  return (
    <div
      role="status"
      aria-label={t('widgets.kit.loadingComponent')}
      className="flex min-h-12 flex-col justify-center gap-2"
    >
      <span className="sr-only">{t('widgets.kit.loadingComponent')}</span>
      <span className="h-3 w-3/4 animate-pulse rounded-lg bg-tile" />
      <span className="h-3 w-1/2 animate-pulse rounded-lg bg-tile/70" />
    </div>
  )
}
