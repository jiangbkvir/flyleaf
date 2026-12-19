import { createPortal } from 'react-dom'
import { ChevronDown, LayoutGrid } from 'lucide-react'
import { Toaster } from 'sonner'
import { BackgroundLayer } from '@/features/wallpaper'
import { Clock } from '@/features/clock'
import { SearchBar } from '@/features/search'
import { SiteNav } from '@/features/bookmarks'
import { Header } from '@/features/header'
import { MotionIconLink } from '@/components/motion/MotionIconControl'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import type { PublicProfile } from '@/types'
import { useI18n } from '@/lib/i18n'

export function PublicHome({ data, slug }: { data: PublicProfile; slug: string }) {
  const { settings } = useApp()
  const { t } = useI18n()
  const showNavOnHome = settings.layout.showNavOnHome

  function scrollToBookmarks() {
    document.getElementById('bookmarks')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div
      className={cn(
        'relative isolate text-fg',
        showNavOnHome ? 'flex h-svh flex-col overflow-hidden' : 'min-h-svh',
      )}
    >
      <BackgroundLayer />
      <Header
        onOpenSettings={() => {}}
        readOnly
        ownerName={data.displayName}
        extraAction={
          <MotionIconLink
            href={`/u/${slug}/tools`}
            effect="tilt"
            className="glass-tile flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-fg-muted transition-colors hover:text-fg"
            icon={<LayoutGrid className="size-3.5" />}
          >
            {t('public.tools')}
          </MotionIconLink>
        }
      />

      <main className={cn(showNavOnHome && 'flex min-h-0 flex-1 flex-col')}>
        <div className={showNavOnHome ? 'flex min-h-0 w-full flex-1 flex-col' : 'contents'}>
          <section
            className={cn(
              'relative z-30 flex flex-col items-center px-4 sm:px-6',
              showNavOnHome
                ? 'shrink-0 pb-5 pt-16 md:pb-6 md:pt-20'
                : 'min-h-[100svh] justify-center pb-20 pt-20',
            )}
          >
            <div
              className={cn(
                'animate-fade-rise flex w-full max-w-3xl flex-col items-center',
                showNavOnHome ? '' : 'relative -translate-y-[6svh] md:-translate-y-[8svh]',
              )}
            >
              <Clock
                dense={showNavOnHome}
                className={
                  showNavOnHome
                    ? 'mb-5 md:mb-6 [@media(min-height:900px)]:mb-8'
                    : 'absolute bottom-full left-1/2 mb-12 -translate-x-1/2 md:mb-16'
                }
              />
              <div
                className="animate-search-in w-full max-w-[720px]"
                style={{ animationDelay: '110ms' }}
              >
                <SearchBar className="max-w-none" readOnly />
              </div>
            </div>

            {showNavOnHome ? null : (
              <button
                type="button"
                onClick={scrollToBookmarks}
                className="absolute inset-x-0 bottom-8 mx-auto flex size-9 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
                aria-label={t('public.browseBookmarks')}
              >
                <ChevronDown className="animate-scroll-hint size-5" />
              </button>
            )}
          </section>

          <div
            className={cn(
              'relative',
              showNavOnHome
                ? 'flex min-h-0 flex-1 flex-col pb-2'
                : 'border-t border-white/5 pb-8 pt-10 md:pt-14',
            )}
          >
            <SiteNav dense={showNavOnHome} readOnly />
          </div>
        </div>
      </main>

      {showNavOnHome ? null : (
        <footer className="relative pb-6 text-center text-[10px] tracking-[0.18em] text-fg-subtle">
          {t('public.sharedFooter', { name: data.displayName })}
        </footer>
      )}

      {createPortal(
        <Toaster
          position="top-center"
          offset={18}
          toastOptions={{ classNames: { toast: 'sonner-toast' } }}
        />,
        document.body,
      )}
    </div>
  )
}
