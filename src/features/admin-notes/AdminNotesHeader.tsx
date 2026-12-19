import { Megaphone, RefreshCw, X } from 'lucide-react'
import {
  DialogClose,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n'

interface AdminNotesHeaderProps {
  refreshing: boolean
  lastFetchedAt: number | null
  onRefresh: () => void
}

export function AdminNotesHeader({
  refreshing,
  lastFetchedAt,
  onRefresh,
}: AdminNotesHeaderProps) {
  const { t, formatTime } = useI18n()

  return (
    <header className="relative flex shrink-0 items-center gap-3 border-b border-[#e3d9c0] bg-[#f3eee2] px-4 py-4 pr-14 sm:px-6">
      <DialogHeader className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <Megaphone
            className="size-5 shrink-0 text-[#5b4a2d]"
            aria-hidden="true"
          />
          <DialogTitle className="text-[#2d2a26]">
            {t('adminNotes.header.title')}
          </DialogTitle>
          {lastFetchedAt ? (
            <span
              aria-hidden="true"
              className="min-w-0 truncate text-[11px] font-normal text-[#8a7d65]"
            >
              {t('adminNotes.header.updatedAt', {
                time: formatTime(lastFetchedAt, {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
                }),
              })}
            </span>
          ) : null}
        </div>
      </DialogHeader>
      <div className="flex shrink-0 items-center">
        <button
          type="button"
          aria-label={
            refreshing
              ? t('adminNotes.header.refreshing')
              : t('adminNotes.header.refresh')
          }
          disabled={refreshing}
          className="flex size-9 items-center justify-center rounded-full border border-[#d8cba8] bg-[#fffaf0] text-[#5b5443] transition hover:bg-[#f0e6cd] disabled:cursor-not-allowed disabled:opacity-55"
          onClick={onRefresh}
        >
          <RefreshCw
            className={`size-4 ${refreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>
      <DialogClose asChild>
        <button
          type="button"
          aria-label={t('adminNotes.header.close')}
          className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full border border-[#d8cba8] bg-[#fffaf0] text-[#5b5443] transition hover:bg-[#f0e6cd]"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </DialogClose>
    </header>
  )
}
