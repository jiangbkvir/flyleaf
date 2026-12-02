import { Quote } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useHitokoto } from '@/widgets/kit/use-hitokoto'
import { defineWidget } from '@/widgets/define-widget'

export function HitokotoBody({
  loading,
  error,
  text,
}: {
  loading: boolean
  error: boolean
  text: string | null
}) {
  const { height } = useCardViewport()
  const large = height > 250

  if (loading) {
    return (
      <div className="flex h-full flex-col justify-center space-y-2">
        <div className="h-3.5 w-full animate-pulse rounded-lg bg-tile" />
        <div className="h-3.5 w-2/3 animate-pulse rounded-lg bg-tile" />
      </div>
    )
  }
  if (error) {
    return (
      <p className="flex h-full items-center justify-center text-center text-xs text-fg-subtle">
        一言获取失败
      </p>
    )
  }
  return (
    <div className="flex h-full min-h-0 items-center justify-center overflow-y-auto">
      <p
        className={cn(
          'text-balance leading-relaxed text-fg',
          large ? 'text-[15px]' : 'text-[13px]',
        )}
      >
        {text}
      </p>
    </div>
  )
}

function QuoteBody() {
  const { text, loading, error } = useHitokoto()
  return <HitokotoBody text={text} loading={loading} error={error} />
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
