import { cn } from '@/lib/utils'
import { useCardViewport } from './card-size'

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
