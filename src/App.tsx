import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'
import { Toaster } from 'sonner'
import { BackgroundLayer } from '@/features/wallpaper/BackgroundLayer'
import { Clock } from '@/features/clock/Clock'
import { SearchBar } from '@/features/search/SearchBar'
import { SiteNav } from '@/features/bookmarks/SiteNav'
import { Header } from '@/components/Header'
import { SettingsSheet, type SettingsTab } from '@/features/settings/SettingsSheet'
import { WallpaperDialog } from '@/features/wallpaper/WallpaperDialog'
import { AccountDialog } from '@/features/account/AccountDialog'
import { PendingDialog } from '@/features/account/PendingDialog'
import { useApp } from '@/store/app-store'
import { SITE } from '@/config/site'
import { cn } from '@/lib/utils'
import { STATIC_MODE } from '@/lib/runtime'

function Home() {
  const { settings } = useApp()
  const showNavOnHome = settings.layout.showNavOnHome
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)

  function openSettings(tab: SettingsTab) {
    setSettingsTab(tab)
    setSettingsOpen(true)
  }

  function scrollToBookmarks() {
    document.getElementById('bookmarks')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div
      className={cn(
        'relative isolate text-fg',
        showNavOnHome
          ? 'flex h-svh flex-col overflow-hidden'
          : 'min-h-svh',
      )}
    >
      <BackgroundLayer />
      <Header onOpenSettings={() => openSettings('appearance')} />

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
                <SearchBar className="max-w-none" onManageEngines={() => openSettings('search')} />
              </div>
            </div>

            {!showNavOnHome ? (
              <button
                type="button"
                onClick={scrollToBookmarks}
                className="absolute inset-x-0 bottom-8 mx-auto flex size-9 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
                aria-label="浏览我的书签"
              >
                <ChevronDown className="animate-scroll-hint size-5" />
              </button>
            ) : null}
          </section>

          <div
            className={cn(
              'relative',
              showNavOnHome
                ? 'flex min-h-0 flex-1 flex-col pb-2'
                : 'border-t border-white/5 pb-8 pt-10 md:pt-14',
            )}
          >
            <SiteNav dense={showNavOnHome} />
          </div>
        </div>
      </main>

      {showNavOnHome ? null : (
        <footer className="relative pb-6 text-center text-[10px] tracking-[0.18em] text-fg-subtle">
          {SITE.name} · {SITE.latin.toUpperCase()} · 本地优先，数据只属于你
        </footer>
      )}

      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        tab={settingsTab}
        onTabChange={setSettingsTab}
        onOpenWallpaper={() => setWallpaperOpen(true)}
      />
      <WallpaperDialog open={wallpaperOpen} onOpenChange={setWallpaperOpen} />
      {STATIC_MODE ? null : (
        <>
          <AccountDialog />
          <PendingDialog />
        </>
      )}
      {createPortal(
        <Toaster
          position="top-center"
          offset={18}
          toastOptions={{
            classNames: {
              toast: 'sonner-toast',
            },
          }}
        />,
        document.body,
      )}
    </div>
  )
}

export default function App() {
  return <Home />
}
