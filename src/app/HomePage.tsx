import { lazy, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'
import { Toaster } from 'sonner'
import { Clock } from '@/features/clock'
import { SearchBar } from '@/features/search'
import { SiteNav } from '@/features/bookmarks'
import { Header } from '@/features/header'
import {
  SettingsSheet,
  preloadSettingsSheet,
  type SettingsTab,
} from '@/features/settings'
import {
  WallpaperDialog,
  preloadWallpaperDialog,
} from '@/features/wallpaper'
import { AccountDialogs, preloadAccountDialog } from '@/features/account'
import { LazyBoundary } from '@/components/async/LazyBoundary'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { STATIC_MODE } from '@/lib/platform/runtime'
import { useClockFullscreen } from '@/app/shell/use-clock-fullscreen'
import { useDocumentMetadata, useI18n } from '@/lib/i18n'
import { workspaceTabTitle } from '@/lib/model/appearance/tab-title'

function loadClockDisplayFullscreen() {
  return import('@/widgets/clock-display-fullscreen')
}

const ClockDisplayFullscreen = lazy(() =>
  loadClockDisplayFullscreen().then((module) => ({
    default: module.ClockDisplayFullscreen,
  })),
)

function Home({
  onPrefetchTools,
  onOpenTools,
  focusSearchRequest = 0,
  onFocusSearchHandled,
}: {
  onPrefetchTools?: () => void
  onOpenTools?: () => void
  focusSearchRequest?: number
  onFocusSearchHandled?: () => void
}) {
  const { settings, dataReady } = useApp()
  const { t } = useI18n()
  useDocumentMetadata(
    workspaceTabTitle(settings.appearance.tabTitle, t('home.metaTitle')),
    t('home.metaDescription'),
  )
  const showNavOnHome = settings.layout.showNavOnHome
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)
  const [settingsMounted, setSettingsMounted] = useState(false)
  const [wallpaperMounted, setWallpaperMounted] = useState(false)
  const {
    isOpen: clockFullscreenOpen,
    open: openClockFullscreen,
    close: closeClockFullscreen,
  } = useClockFullscreen()

  function openSettings(tab: SettingsTab) {
    setSettingsMounted(true)
    setSettingsTab(tab)
    setSettingsOpen(true)
  }

  function openWallpaper() {
    setWallpaperMounted(true)
    setWallpaperOpen(true)
  }

  function scrollToBookmarks() {
    document.getElementById('bookmarks')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function openClockFullscreenWhenReady() {
    if (dataReady) openClockFullscreen()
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
      <Header
        onOpenSettings={() => openSettings('appearance')}
        onPrefetchAccount={preloadAccountDialog}
        onPrefetchSettings={preloadSettingsSheet}
        onPrefetchTools={onPrefetchTools}
        onOpenClockFullscreen={openClockFullscreenWhenReady}
        onPrefetchClockFullscreen={() => void loadClockDisplayFullscreen()}
        onOpenTools={onOpenTools}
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
                <SearchBar
                  className="max-w-none"
                  focusRequest={focusSearchRequest}
                  onFocusRequestHandled={onFocusSearchHandled}
                  onManageEngines={() => openSettings('search')}
                />
              </div>
            </div>

            {!showNavOnHome ? (
              <button
                type="button"
                onClick={scrollToBookmarks}
                className="absolute inset-x-0 bottom-8 mx-auto flex size-9 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
                aria-label={t('home.browseBookmarks')}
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
          {t('app.footer', {
            name: t('common.appName'),
            latin: t('common.brandLatin').toUpperCase(),
          })}
        </footer>
      )}

      {clockFullscreenOpen && dataReady ? (
        createPortal(
          <div data-clock-fullscreen-layer="true" className="contents">
            <LazyBoundary
              label={t('header.clock')}
              variant="dialog"
              resetKey={clockFullscreenOpen}
              onClose={closeClockFullscreen}
            >
              <ClockDisplayFullscreen />
            </LazyBoundary>
          </div>,
          document.body,
        )
      ) : null}
      {settingsMounted || settingsOpen ? (
        <LazyBoundary
          label={t('settings.title')}
          variant="dialog"
          resetKey={settingsOpen}
          onClose={() => {
            setSettingsOpen(false)
            setSettingsMounted(false)
          }}
        >
          <SettingsSheet
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            tab={settingsTab}
            onTabChange={setSettingsTab}
            onOpenWallpaper={openWallpaper}
            onPrefetchWallpaper={preloadWallpaperDialog}
          />
        </LazyBoundary>
      ) : null}
      {wallpaperMounted || wallpaperOpen ? (
        <LazyBoundary
          label={t('home.wallpaperLibrary')}
          variant="dialog"
          resetKey={wallpaperOpen}
          onClose={() => {
            setWallpaperOpen(false)
            setWallpaperMounted(false)
          }}
        >
          <WallpaperDialog open={wallpaperOpen} onOpenChange={setWallpaperOpen} />
        </LazyBoundary>
      ) : null}
      {STATIC_MODE ? null : <AccountDialogs />}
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

export default function App({
  onPrefetchTools,
  onOpenTools,
  focusSearchRequest,
  onFocusSearchHandled,
}: {
  onPrefetchTools?: () => void
  onOpenTools?: () => void
  focusSearchRequest?: number
  onFocusSearchHandled?: () => void
}) {
  return (
    <Home
      onPrefetchTools={onPrefetchTools}
      onOpenTools={onOpenTools}
      focusSearchRequest={focusSearchRequest}
      onFocusSearchHandled={onFocusSearchHandled}
    />
  )
}
