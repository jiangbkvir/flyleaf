import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Home, Loader2 } from 'lucide-react'
import { Toaster } from 'sonner'
import { BackgroundLayer } from '@/features/wallpaper/BackgroundLayer'
import { Clock } from '@/features/clock/Clock'
import { SearchBar } from '@/features/search/SearchBar'
import { SiteNav } from '@/features/bookmarks/SiteNav'
import { Header } from '@/components/Header'
import { getPublicProfile } from '@/lib/cloud'
import { AppProvider, useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import type { PublicProfile } from '@/types'

function PublicHome({ data }: { data: PublicProfile }) {
  const { settings } = useApp()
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
                aria-label="浏览公开书签"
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
          {data.displayName} · 由扉页 Flyleaf 分享 · 数据实时来自云端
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

export function PublicPage({ slug }: { slug: string }) {
  const [data, setData] = useState<PublicProfile | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getPublicProfile(slug)
      .then((profile) => {
        if (cancelled) return
        setData(profile)
        document.title = `${profile.displayName} · 扉页 Flyleaf`
        const description = document.querySelector('meta[name="description"]')
        description?.setAttribute(
          'content',
          `${profile.displayName} 的扉页主页：搜索、书签与每日信息起点。`,
        )
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setError(reason instanceof Error ? reason.message : '主页加载失败')
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  if (error) {
    return (
      <div className="relative flex min-h-svh flex-col items-center justify-center bg-[#0b0d10] px-6 text-center text-white">
        <div className="glass-panel max-w-md rounded-3xl px-8 py-10">
          <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Flyleaf</p>
          <h1 className="mt-3 text-xl font-semibold">这个主页暂时无法访问</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/60">{error}</p>
          <a
            href="/"
            className="accent-solid accent-glow mt-6 inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium text-[var(--accent-fg)]"
          >
            <Home className="size-4" />
            回到扉页
          </a>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-[#0b0d10] text-white/60">
        <Loader2 className="size-5 animate-spin" />
        <p className="text-[11px] uppercase tracking-[0.2em]">加载主页</p>
      </div>
    )
  }

  return (
    <AppProvider initialData={data.data} persist={false}>
      <PublicHome data={data} />
    </AppProvider>
  )
}
