import { useEffect, useState, type ReactNode } from 'react'
import { BookOpen, Home, LayoutGrid, Settings2 } from 'lucide-react'
import { AccountButton } from '@/app/shell/AccountButton'
import { SITE } from '@/config/site'
import { useApp } from '@/store/app-store'
import { ThemeToggle } from '@/app/shell/ThemeToggle'
import { cn } from '@/lib/utils'
import { publicAsset, STATIC_MODE } from '@/lib/platform/runtime'
import { handleInternalLink } from '@/lib/platform/navigation'

export function Header({
  onOpenSettings,
  className,
  readOnly = false,
  ownerName,
  homeIcon = false,
  extraAction,
}: {
  onOpenSettings: () => void
  className?: string
  readOnly?: boolean
  ownerName?: string
  homeIcon?: boolean
  extraAction?: ReactNode
}) {
  const { settings } = useApp()
  const [scrolled, setScrolled] = useState(false)
  const showBrand = settings.layout.showBrand !== false

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const brand = (
    <>
      <div className="accent-solid accent-glow flex size-9 items-center justify-center rounded-[12px] transition-transform duration-500 ease-out hover:-rotate-6 hover:scale-105">
        <BookOpen className="size-4.5" strokeWidth={1.8} />
      </div>
      <div className="flex flex-col">
        <span className="text-[15px] font-semibold leading-tight tracking-wide text-fg">
          {SITE.name}
          <span className="ml-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-fg-subtle">
            {SITE.latin}
          </span>
        </span>
        <span className="hidden text-[10px] tracking-wide text-fg-subtle sm:block">
          {readOnly && ownerName ? `由 ${ownerName} 分享` : SITE.slogan}
        </span>
      </div>
    </>
  )

  return (
    <header
      data-scrolled={scrolled ? 'true' : 'false'}
      className={cn(
        'site-header pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 py-4 md:px-7 md:py-5',
        className,
      )}
    >
      {showBrand ? (
        <div
          className="animate-enter pointer-events-auto flex items-center gap-2.5"
          style={{ animationDelay: '40ms' }}
        >
          {readOnly ? (
            <a href="/" className="flex items-center gap-2.5">
              {brand}
            </a>
          ) : (
            brand
          )}
        </div>
      ) : null}

      <div
        className="animate-enter pointer-events-auto ml-auto flex items-center gap-2"
        style={{ animationDelay: '150ms' }}
      >
        {extraAction}
        {settings.clock.showTime || readOnly ? null : (
          <span className="hidden text-xs text-fg-muted md:inline">{SITE.slogan}</span>
        )}
        {!readOnly ? (
          <a
            href={homeIcon ? publicAsset('/') : publicAsset('/tools')}
            onClick={(event) =>
              handleInternalLink(event, homeIcon ? publicAsset('/') : publicAsset('/tools'))
            }
            className="glass-tile flex size-10 items-center justify-center rounded-full text-fg-muted transition hover:text-fg"
            aria-label={homeIcon ? '返回首页' : '资讯与工具'}
          >
            {homeIcon ? (
              <Home className="size-[17px]" strokeWidth={1.8} />
            ) : (
              <LayoutGrid className="size-[17px]" strokeWidth={1.8} />
            )}
          </a>
        ) : null}
        <ThemeToggle />
        {readOnly ? (
          <a
            href="/"
            className="glass-tile flex h-10 items-center justify-center rounded-full px-3.5 text-xs font-medium text-fg-muted transition hover:text-fg"
          >
            创建我的扉页
          </a>
        ) : (
          <>
            {STATIC_MODE ? null : <AccountButton />}
            <button
              type="button"
              onClick={onOpenSettings}
              className="settings-trigger glass-tile flex size-10 items-center justify-center rounded-full text-fg-muted hover:text-fg"
              aria-label="打开设置"
            >
              <Settings2 className="size-[17px]" strokeWidth={1.8} />
            </button>
          </>
        )}
      </div>
    </header>
  )
}
