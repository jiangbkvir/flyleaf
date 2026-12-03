import { Quote } from 'lucide-react'
import { cn } from '@/lib/utils'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useHitokoto } from '@/widgets/kit/use-hitokoto'
import { defineWidget } from '@/widgets/define-widget'

export function HitokotoBody({
  loading,
  refreshing,
  error,
  text,
  onRefresh,
}: {
  loading: boolean
  refreshing: boolean
  error: boolean
  text: string | null
  onRefresh: () => void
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
          label="换一句每日一言"
        />
      </div>
      {loading && !text ? (
        <div className="flex h-full flex-col justify-center space-y-2 pr-7">
          <div className="h-3.5 w-full animate-pulse rounded-lg bg-tile" />
          <div className="h-3.5 w-2/3 animate-pulse rounded-lg bg-tile" />
        </div>
      ) : error && !text ? (
        <p className="flex h-full items-center justify-center px-6 text-center text-xs text-fg-subtle">
          一言获取失败，点右上角刷新重试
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

function QuoteBody() {
  const { text, loading, refreshing, error, retry } = useHitokoto()
  return (
    <HitokotoBody
      text={text}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={retry}
    />
  )
}

export default defineWidget({
  id: 'quote',
  title: '每日一言',
  description: '每次打开页面获取一句新的一言',
  icon: Quote,
  category: '其他',
  order: 120,
  autoAdd: true,
  size: { w: 4, h: 2 },
  maxRows: 3,
  fillHeight: true,
  Body: QuoteBody,
})
