import { RefreshCw, StickyNote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n'

export function AdminNotesSkeleton() {
  const { t } = useI18n()

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
    >
      <span className="sr-only">{t('adminNotes.states.loading')}</span>
      <div
        className="grid w-full max-w-md grid-cols-2 gap-4"
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-[2px] border-t-[3px] border-white/10 bg-white/[0.08] shadow-[0_8px_20px_rgba(0,0,0,0.18)]"
            style={{
              animationDelay: `${index * 70}ms`,
              transform: `rotate(${index % 2 === 0 ? -1.5 : 1.5}deg)`,
            }}
          />
        ))}
      </div>
    </div>
  )
}

export function AdminNotesEmpty({ canManage }: { canManage: boolean }) {
  const { t } = useI18n()
  if (!canManage) return null

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center">
      <div className="max-w-sm text-white/55">
        <StickyNote className="mx-auto size-7 opacity-60" aria-hidden="true" />
        <p className="mt-2 text-sm leading-6 tracking-wide drop-shadow-[0_1px_0_rgba(0,0,0,0.35)]">
          {t('adminNotes.states.empty')}
        </p>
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
  const { t } = useI18n()

  return (
    <div
      role="alert"
      className="absolute inset-0 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#243627]/95 px-5 py-6 text-center text-[#fdf6e1] shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
        <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-[#fdf6e1]/10 text-[#ffd8a8]">
          <RefreshCw className="size-5" aria-hidden="true" />
        </span>
        <h3 className="mt-3 text-sm font-semibold">
          {t('adminNotes.states.errorTitle')}
        </h3>
        <p className="mt-1 text-xs leading-5 text-white/65">{message}</p>
        <Button
          type="button"
          variant="secondary"
          className="mt-4 bg-[#fdf6e1] text-[#4a3a1f] hover:bg-[#f4e8c9]"
          onClick={onRetry}
        >
          <RefreshCw aria-hidden="true" />
          {t('common.retry')}
        </Button>
      </div>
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
  const { t, formatTime } = useI18n()
  if (!offline && !stale) return null
  const fetched = lastFetchedAt
    ? formatTime(lastFetchedAt, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : null
  return (
    <div
      role="status"
      className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#d6bd83] bg-[#fff3d6] px-3 py-2 text-[11px] leading-5 text-[#5e451c]"
    >
      <span className="font-medium">
        {offline
          ? t('adminNotes.states.offline')
          : t('adminNotes.states.stale')}
      </span>
      {fetched ? (
        <span className="opacity-70">
          {t('adminNotes.states.cachedAt', { time: fetched })}
        </span>
      ) : null}
      {!offline ? (
        <button
          type="button"
          className="ml-auto min-h-9 rounded-lg px-2.5 font-medium underline decoration-current/30 underline-offset-4 hover:bg-black/5"
          disabled={refreshing}
          onClick={onRetry}
        >
          {t('adminNotes.states.refreshAgain')}
        </button>
      ) : null}
    </div>
  )
}
