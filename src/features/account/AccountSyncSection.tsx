import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getMediaQuota } from '@/lib/api/cloud'
import { useI18n } from '@/lib/i18n'
import { useAccount } from '@/store/account-store'
import { cn, formatFileSize } from '@/lib/utils'

export function AccountSyncSection() {
  const { meta, syncState, syncNow } = useAccount()
  const { t } = useI18n()
  const [quota, setQuota] = useState<{ used: number; limit: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    getMediaQuota()
      .then((result) => {
        if (!cancelled) setQuota({ used: result.used, limit: result.limit })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [meta?.version])

  return (
    <section className="space-y-3 rounded-2xl border border-[var(--line)] p-4">
      <div className="flex items-center gap-2">
        <RefreshCw className="size-4 text-fg-muted" />
        <h3 className="text-sm font-semibold text-fg">
          {t('account.sync.title')}
        </h3>
      </div>
      <div className="flex items-center justify-between text-[11px] text-fg-muted">
        <span>{t('account.sync.mediaSpace')}</span>
        <span className="tabular">
          {quota
            ? `${formatFileSize(quota.used)} / ${formatFileSize(quota.limit)}`
            : t('account.sync.loading')}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-tile">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: quota ? `${Math.min(100, (quota.used / quota.limit) * 100)}%` : '0%' }}
        />
      </div>
      <Button
        size="sm"
        variant="secondary"
        className="w-full"
        onClick={() => void syncNow()}
        disabled={syncState === 'syncing'}
      >
        <RefreshCw className={cn('size-3.5', syncState === 'syncing' && 'animate-spin')} />
        {t('account.sync.now')}
      </Button>
    </section>
  )
}
