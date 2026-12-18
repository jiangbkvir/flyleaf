export function WidgetBodyFallback() {
  return (
    <div
      role="status"
      aria-label="正在加载组件"
      className="flex min-h-12 flex-col justify-center gap-2"
    >
      <span className="sr-only">正在加载组件</span>
      <span className="h-3 w-3/4 animate-pulse rounded-lg bg-tile" />
      <span className="h-3 w-1/2 animate-pulse rounded-lg bg-tile/70" />
    </div>
  )
}
