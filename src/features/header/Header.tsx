import { useEffect, useState, type ReactNode } from 'react'
import { BookOpen, Clock4, Home, LayoutGrid, Settings2 } from 'lucide-react'
import { m, useReducedMotion } from 'motion/react'
import { AccountButton } from './AccountButton'
import {
  MotionIconButton,
  MotionIconLink,
} from '@/components/motion/MotionIconControl'
import { useApp } from '@/store/app-store'
import { ThemeToggle } from './ThemeToggle'
import { cn } from '@/lib/utils'
import { STATIC_MODE } from '@/lib/platform/runtime'
import { appHref, handleInternalLink } from '@/lib/platform/navigation'
import { useI18n } from '@/lib/i18n'

export function Header({
  onOpenSettings,
  className,
  readOnly = false,
  ownerName,
  homeIcon = false,
  extraAction,
  onPrefetchAccount,
  onPrefetchSettings,
  onPrefetchTools,
  onOpenClockFullscreen,
  onPrefetchClockFullscreen,
  onNavigateHome,
  onOpenTools,
}: {
  onOpenSettings: () => void
  className?: string
  readOnly?: boolean
  ownerName?: string
  homeIcon?: boolean
  extraAction?: ReactNode
  onPrefetchAccount?: () => void
  onPrefetchSettings?: () => void
  onPrefetchTools?: () => void
  onOpenClockFullscreen?: () => void
  onPrefetchClockFullscreen?: () => void
  onNavigateHome?: () => void
  onOpenTools?: () => void
}) {
  const { settings } = useApp()
  const { t } = useI18n()
  const [scrolled, setScrolled] = useState(false)
  const reducedMotion = useReducedMotion()
  const showBrand = settings.layout.showBrand !== false
  const homeHref = appHref('/')
  const toolsHref = appHref('/tools')
  const localNavigation = homeIcon ? onNavigateHome : onOpenTools

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const brand = (
    <>
      <m.span
        className="accent-solid accent-glow flex size-9 items-center justify-center rounded-[12px]"
        whileHover={reducedMotion ? undefined : { rotate: -6, scale: 1.06 }}
        whileTap={reducedMotion ? undefined : { scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      >
        <BookOpen className="size-4.5" strokeWidth={1.8} />
      </m.span>
      <div className="flex flex-col">
        <span className="text-[15px] font-semibold leading-tight tracking-wide text-fg">
          {t('common.appName')}
          <span className="ml-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-fg-subtle">
            {t('common.brandLatin')}
          </span>
        </span>
        <span className="hidden text-[10px] tracking-wide text-fg-subtle sm:block">
          {readOnly && ownerName
            ? t('header.sharedBy', { name: ownerName })
            : t('home.tagline')}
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
            <a href={homeHref} className="flex items-center gap-2.5">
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
          <span className="hidden text-xs text-fg-muted md:inline">
            {t('home.tagline')}
          </span>
        )}
        {!readOnly ? (
          <MotionIconLink
            href={homeIcon ? homeHref : toolsHref}
            onPointerEnter={onPrefetchTools}
            onFocus={onPrefetchTools}
            onClick={(event) => {
              if (
                localNavigation &&
                event.button === 0 &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              ) {
                event.preventDefault()
                localNavigation()
                return
              }
              handleInternalLink(event, homeIcon ? homeHref : toolsHref)
            }}
            effect="tilt"
            className="glass-tile flex size-10 items-center justify-center rounded-full text-fg-muted transition-colors hover:text-fg"
            aria-label={homeIcon ? t('header.home') : t('header.tools')}
            icon={homeIcon ? (
              <Home className="size-[17px]" strokeWidth={1.8} />
            ) : (
              <LayoutGrid className="size-[17px]" strokeWidth={1.8} />
            )}
          />
        ) : null}
        {onOpenClockFullscreen && settings.clock.showClockFullscreenShortcut !== false ? (
          <MotionIconButton
            data-clock-fullscreen-trigger="true"
            onClick={onOpenClockFullscreen}
            onPointerEnter={onPrefetchClockFullscreen}
            onFocus={onPrefetchClockFullscreen}
            effect="clock"
            className="glass-tile flex size-10 items-center justify-center rounded-full text-fg-muted transition-colors hover:text-fg"
            aria-label={t('header.openClock')}
            title={t('header.clock')}
            icon={<Clock4 className="size-[17px]" strokeWidth={1.8} />}
          />
        ) : null}
        <ThemeToggle />
        {readOnly ? (
          <MotionIconLink
            href={homeHref}
            effect="nudge"
            className="glass-tile flex h-10 items-center justify-center rounded-full px-3.5 text-xs font-medium text-fg-muted transition-colors hover:text-fg"
          >
            {t('header.createMine')}
          </MotionIconLink>
        ) : (
          <>
            {STATIC_MODE ? null : <AccountButton onPrefetch={onPrefetchAccount} />}
            <MotionIconButton
              onClick={onOpenSettings}
              onPointerEnter={onPrefetchSettings}
              onFocus={onPrefetchSettings}
              effect="spin"
              className="settings-trigger glass-tile flex size-10 items-center justify-center rounded-full text-fg-muted transition-colors hover:text-fg"
              aria-label={t('header.openSettings')}
              icon={<Settings2 className="size-[17px]" strokeWidth={1.8} />}
            />
          </>
        )}
      </div>
    </header>
  )
}
