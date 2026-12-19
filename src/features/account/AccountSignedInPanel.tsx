import { Check, Loader2, LogOut, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAccount } from '@/store/account-store'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { AccountProfileSection } from './AccountProfileSection'
import { AccountShareSection } from './AccountShareSection'
import { AccountSyncSection } from './AccountSyncSection'

export function AccountSignedInPanel() {
  const { user, syncState, syncError, logout, setAccountOpen } = useAccount()
  const { t } = useI18n()

  if (!user) return null

  const syncLabel =
    syncState === 'syncing'
      ? t('account.sync.statusSyncing')
      : syncState === 'error'
        ? t('account.sync.statusError')
        : t('account.sync.statusSynced')

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl bg-tile px-4 py-3">
        <span className="accent-solid flex size-11 shrink-0 items-center justify-center rounded-full text-base font-semibold text-[var(--accent-fg)]">
          {user.displayName.trim().slice(0, 1).toUpperCase() || <UserRound className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-fg">{user.displayName}</p>
          <p className="truncate text-[11px] text-fg-subtle">{user.email}</p>
        </div>
        <span
          className={cn(
            'flex items-center gap-1 rounded-full px-2 py-1 text-[10px]',
            syncState === 'error'
              ? 'bg-red-500/10 text-red-500'
              : syncState === 'syncing'
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
          )}
        >
          {syncState === 'syncing' ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Check className="size-3" />
          )}
          {syncLabel}
        </span>
      </div>

      {syncError ? (
        <p className="rounded-xl bg-red-500/10 px-3 py-2 text-[11px] text-red-500">{syncError}</p>
      ) : null}

      <AccountShareSection />
      <AccountSyncSection />
      <AccountProfileSection />

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          className="flex-1 text-red-500 hover:text-red-500"
          onClick={() => {
            setAccountOpen(false)
            void logout()
          }}
        >
          <LogOut className="size-3.5" />
          {t('account.sync.logout')}
        </Button>
      </div>
    </div>
  )
}
