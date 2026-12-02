import { AlertCircle, Loader2, PackageOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function WidgetLoading({
  label = '加载中',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex h-full min-h-16 flex-col items-center justify-center gap-2 text-fg-subtle',
        className,
      )}
    >
      <Loader2 className="size-4 animate-spin" />
      <p className="text-[11px]">{label}</p>
    </div>
  )
}

export function WidgetError({
  message = '加载失败，请稍后重试',
  onRetry,
  className,
}: {
  message?: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex h-full min-h-16 flex-col items-center justify-center gap-2 px-3 text-center text-fg-subtle',
        className,
      )}
    >
      <AlertCircle className="size-4 text-red-400" />
      <p className="text-[11px] leading-relaxed">{message}</p>
      {onRetry ? (
        <Button size="sm" variant="ghost" onClick={onRetry}>
          重试
        </Button>
      ) : null}
    </div>
  )
}

export function WidgetEmpty({
  message = '暂无内容',
  className,
}: {
  message?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex h-full min-h-16 flex-col items-center justify-center gap-2 text-fg-subtle',
        className,
      )}
    >
      <PackageOpen className="size-4" />
      <p className="text-[11px]">{message}</p>
    </div>
  )
}
