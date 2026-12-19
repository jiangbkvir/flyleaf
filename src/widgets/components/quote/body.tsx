import { cn } from '@/lib/utils'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useHitokoto } from '@/widgets/kit/use-hitokoto'
import { useWidgetI18n } from '@/lib/i18n'
import zhCNMessages from './i18n/zh-CN'

function HitokotoBody({
  loading,
  refreshing,
  error,
  text,
  onRefresh,
  refreshLabel,
  errorLabel,
}: {
  loading: boolean
  refreshing: boolean
  error: boolean
  text: string | null
  onRefresh: () => void
  refreshLabel: string
  errorLabel: string
}) {
  const { height } = useCardViewport()
  const large = height > 250
  const busy = loading || refreshing

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="absolute right-0 top-0 z-10">
        <WidgetRefreshButton
          onRefresh={onRefresh}
          loading={busy}
          label={refreshLabel}
        />
      </div>
      {loading && !text ? (
        <div className="flex h-full flex-col justify-center space-y-2 pr-7">
          <div className="h-3.5 w-full animate-pulse rounded-lg bg-tile" />
          <div className="h-3.5 w-2/3 animate-pulse rounded-lg bg-tile" />
        </div>
      ) : error && !text ? (
        <p className="flex h-full items-center justify-center px-6 text-center text-xs text-fg-subtle">
          {errorLabel}
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6">
          <p
            className={cn(
              'text-balance leading-relaxed text-fg',
              large ? 'text-[15px]' : 'text-[13px]',
            )}
          >
            {text}
          </p>
        </div>
      )}
    </div>
  )
}

export default function QuoteBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('quote')
  const { text, loading, refreshing, error, retry } = useHitokoto()
  return (
    <HitokotoBody
      text={text}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={retry}
      refreshLabel={t('actions.refresh')}
      errorLabel={t('states.error')}
    />
  )
}

