import { Plus, RefreshCw, StickyNote } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function AdminNotesSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">正在加载留言</span>
      <div
        className="columns-1 gap-4 sm:columns-2 [column-fill:_balance]"
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="mb-4 h-36 animate-pulse break-inside-avoid rounded-[18px] bg-[color-mix(in_srgb,var(--panel-strong)_58%,transparent)] shadow-[0_12px_30px_-20px_rgba(45,32,15,0.55)]"
            style={{ animationDelay: `${index * 70}ms` }}
          />
        ))}
      </div>
    </div>
  )
}

export function AdminNotesEmpty({
  canManage,
  onCreate,
}: {
  canManage: boolean
  onCreate: () => void
}) {
  return (
    <div className="flex min-h-64 items-center justify-center px-2 py-6">
      <div
        className="w-full max-w-sm rotate-[-1.5deg] rounded-[18px] px-6 py-8 text-center shadow-[0_22px_50px_-26px_rgba(41,28,12,0.65)]"
        style={{
          backgroundColor: '#f6e7a8',
          color: '#372d1b',
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.13) 0 1px, transparent 1px 4px)',
        }}
      >
        <StickyNote className="mx-auto size-7 opacity-55" aria-hidden="true" />
        <h3 className="mt-3 text-sm font-semibold">留言板还是空白</h3>
        <p className="mt-1 text-xs leading-5 opacity-70">
          {canManage ? '贴一张留言，让所有访客看到最新公告。' : '管理员发布公告后，会出现在这里。'}
        </p>
        {canManage ? (
          <Button
            type="button"
            size="sm"
            className="mt-4 text-white"
            onClick={onCreate}
          >
            <Plus className="size-3.5" />
            贴第一张留言
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export function AdminNotesError({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="mx-auto flex min-h-56 max-w-md flex-col items-center justify-center rounded-2xl border border-black/10 bg-[color-mix(in_srgb,var(--panel-strong)_86%,transparent)] px-6 py-8 text-center shadow-lg"
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:text-red-300">
        <RefreshCw className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-fg">留言暂时没有加载出来</h3>
      <p className="mt-1 text-xs leading-5 text-fg-muted">{message}</p>
      <Button type="button" variant="secondary" className="mt-4" onClick={onRetry}>
        <RefreshCw className="size-4" />
        重试
      </Button>
    </div>
  )
}

export function AdminNotesCacheNotice({
  offline,
  stale,
  lastFetchedAt,
  refreshing,
  onRetry,
}: {
  offline: boolean
  stale: boolean
  lastFetchedAt: number | null
  refreshing: boolean
  onRetry: () => void
}) {
  if (!offline && !stale) return null
  const fetched = lastFetchedAt
    ? new Intl.DateTimeFormat('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(lastFetchedAt))
    : null
  return (
    <div
      role="status"
      className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-700/15 bg-amber-100/70 px-3 py-2 text-[11px] leading-5 text-amber-950 dark:border-amber-200/15 dark:bg-amber-950/45 dark:text-amber-100"
    >
      <span className="font-medium">
        {offline ? '当前离线，正在显示上次缓存的内容。' : '刷新失败，正在显示上次缓存的内容。'}
      </span>
      {fetched ? <span className="opacity-70">缓存于 {fetched}</span> : null}
      {!offline ? (
        <button
          type="button"
          className="ml-auto min-h-9 rounded-lg px-2.5 font-medium underline decoration-current/30 underline-offset-4 hover:bg-black/5 dark:hover:bg-white/10"
          disabled={refreshing}
          onClick={onRetry}
        >
          重新刷新
        </button>
      ) : null}
    </div>
  )
}
