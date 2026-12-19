import { LogIn, UserRound } from 'lucide-react'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { useAccount } from '@/store/account-store'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'

export function AccountButton({
  className,
  onPrefetch,
}: {
  className?: string
  onPrefetch?: () => void
}) {
  const { status, user, syncState, setAccountOpen } = useAccount()
  const { t } = useI18n()

  if (status === 'loading') {
    return (
      <span
        className={cn(
          'glass-tile flex size-10 items-center justify-center rounded-full text-fg-subtle',
          className,
        )}
      >
        <span className="size-4 animate-pulse rounded-full bg-current opacity-40" />
      </span>
    )
  }

  if (status === 'anon' || !user) {
    return (
      <MotionIconButton
        onClick={() => setAccountOpen(true)}
        onPointerEnter={onPrefetch}
        onFocus={onPrefetch}
        effect="nudge"
        className={cn(
          'glass-tile flex size-10 items-center justify-center rounded-full text-fg-muted transition-colors hover:text-fg',
          className,
        )}
        aria-label={t('header.loginOrRegister')}
        title={t('header.loginOrRegister')}
        icon={<LogIn className="size-[17px]" strokeWidth={1.8} />}
      />
    )
  }

  return (
    <MotionIconButton
      onClick={() => setAccountOpen(true)}
      onPointerEnter={onPrefetch}
      onFocus={onPrefetch}
      effect="pop"
      interaction="pop"
      className={cn(
        'glass-tile relative flex size-10 items-center justify-center rounded-full text-fg transition-colors',
        className,
      )}
      aria-label={t('header.accountSettings')}
      title={user.displayName}
      icon={
        <span className="accent-solid flex size-7 items-center justify-center rounded-full text-[11px] font-semibold text-[var(--accent-fg)]">
          {user.displayName.trim().slice(0, 1).toUpperCase() || (
            <UserRound className="size-3.5" />
          )}
        </span>
      }
    >
      <span
        className={cn(
          'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-[var(--panel)]',
          syncState === 'syncing'
            ? 'animate-pulse bg-amber-400'
            : syncState === 'error'
              ? 'bg-red-500'
              : 'bg-emerald-500',
        )}
      />
    </MotionIconButton>
  )
}
