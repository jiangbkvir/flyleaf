import { LogIn, UserRound } from 'lucide-react'
import { useAccount } from '@/store/account-store'
import { cn } from '@/lib/utils'

export function AccountButton({ className }: { className?: string }) {
  const { status, user, syncState, setAccountOpen } = useAccount()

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
      <button
        type="button"
        onClick={() => setAccountOpen(true)}
        className={cn(
          'glass-tile flex size-10 items-center justify-center rounded-full text-fg-muted transition hover:text-fg',
          className,
        )}
        aria-label="登录或注册"
        title="登录 / 注册"
      >
        <LogIn className="size-[17px]" strokeWidth={1.8} />
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setAccountOpen(true)}
      className={cn(
        'glass-tile relative flex size-10 items-center justify-center rounded-full text-fg transition hover:scale-105',
        className,
      )}
      aria-label="打开账户与分享设置"
      title={user.displayName}
    >
      <span className="accent-solid flex size-7 items-center justify-center rounded-full text-[11px] font-semibold text-[var(--accent-fg)]">
        {user.displayName.trim().slice(0, 1).toUpperCase() || <UserRound className="size-3.5" />}
      </span>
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
    </button>
  )
}
