import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Home, LayoutGrid, Loader2, LockKeyhole } from 'lucide-react'
import { Toaster } from 'sonner'
import { BackgroundLayer } from '@/features/wallpaper'
import { Clock } from '@/features/clock'
import { SearchBar } from '@/features/search'
import { SiteNav } from '@/features/bookmarks'
import { Header } from '@/app/shell/Header'
import { getPublicProfile } from '@/lib/api/cloud'
import { AppProvider, useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { cardTypeOf, isGroupItem } from '@/lib/model/tools/layout'
import { getWidget } from '@/widgets/registry'
import type { PublicProfile } from '@/types'

function PublicHome({ data, slug }: { data: PublicProfile; slug: string }) {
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
        extraAction={
          <a
            href={`/u/${slug}/tools`}
            className="glass-tile flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-fg-muted transition hover:text-fg"
          >
            <LayoutGrid className="size-3.5" />
            工具
          </a>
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

function PublicTools({ data, slug }: { data: PublicProfile; slug: string }) {
  const { tools } = useApp()
  const [activePageId, setActivePageId] = useState(tools.activePageId)
  const pages = tools.pages
  const activePage =
    pages.find((page) => page.id === activePageId) ??
    pages.find((page) => page.id === tools.activePageId) ??
    pages[0]

  useEffect(() => {
    if (activePage && activePage.id !== activePageId) setActivePageId(activePage.id)
  }, [activePage, activePageId])

  return (
    <div className="relative isolate min-h-svh text-fg">
      <BackgroundLayer />
      <Header
        onOpenSettings={() => {}}
        readOnly
        ownerName={data.displayName}
        extraAction={
          <a
            href={`/u/${slug}`}
            className="glass-tile flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-fg-muted transition hover:text-fg"
          >
            <Home className="size-3.5" />
            主页
          </a>
        }
      />

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-24 sm:px-6 md:pt-28">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-fg-subtle">
              {data.displayName} 的工具仪表盘
            </p>
            <h1 className="mt-1.5 text-lg font-semibold tracking-wide text-fg">
              只公开布局，卡片内容仅主人可见
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-tile/60 px-3 py-1.5 text-[11px] text-fg-subtle backdrop-blur">
            <LockKeyhole className="size-3.5" />
            只读访问
          </span>
        </div>

        {pages.length > 1 ? (
          <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto pb-1">
            {pages.map((page, index) => (
              <button
                key={page.id}
                type="button"
                onClick={() => setActivePageId(page.id)}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1.5 text-[11px] transition',
                  page.id === activePage?.id
                    ? 'border-accent/50 bg-accent/15 font-medium text-accent'
                    : 'border-[var(--line)] bg-tile/50 text-fg-subtle hover:text-fg',
                )}
              >
                {page.title?.trim() || `第 ${index + 1} 页`}
              </button>
            ))}
          </div>
        ) : null}

        {activePage && activePage.layout.length > 0 ? (
          <div className="overflow-x-auto pb-2">
            <div
              className="grid min-w-[680px] gap-3"
              style={{
                gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                gridAutoRows: '80px',
              }}
            >
              {activePage.layout.map((item) => {
                const children = isGroupItem(item) ? item.children : [item.i]
                const activeChildId =
                  item.activeId && children.includes(item.activeId)
                    ? item.activeId
                    : children[0]
                const activeMeta = getWidget(cardTypeOf(activeChildId ?? item.i))
                if (!activeMeta) return null
                const ActiveIcon = activeMeta.icon
                return (
                  <section
                    key={item.i}
                    className="glass-panel glass-card flex min-h-0 flex-col overflow-hidden rounded-[20px]"
                    style={{
                      gridColumn: `${item.x + 1} / span ${item.w}`,
                      gridRow: `${item.y + 1} / span ${item.h}`,
                    }}
                  >
                    <header className="flex shrink-0 items-center gap-1.5 border-b border-[var(--line)] px-3 py-2">
                      <span className="shrink-0 text-accent">
                        <ActiveIcon className="size-4" strokeWidth={1.9} />
                      </span>
                      <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-wide text-fg">
                        {activeMeta.title}
                      </h2>
                      <LockKeyhole className="size-3.5 shrink-0 text-fg-subtle" />
                    </header>
                    {isGroupItem(item) ? (
                      <div className="border-b border-[var(--line)] px-3 py-2">
                        <div className="no-scrollbar flex gap-1 overflow-x-auto">
                          {children.map((childId) => {
                            const childMeta = getWidget(cardTypeOf(childId))
                            if (!childMeta) return null
                            const active = childId === activeChildId
                            return (
                              <span
                                key={childId}
                                className={cn(
                                  'shrink-0 rounded-lg px-2 py-1 text-[10px] font-medium',
                                  active
                                    ? 'bg-accent/14 text-accent'
                                    : 'bg-tile/60 text-fg-subtle',
                                )}
                              >
                                {childMeta.title}
                              </span>
                            )
                          })}
                        </div>
                      </div>
                    ) : null}
                    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 p-3 text-center text-fg-subtle">
                      <LockKeyhole className="size-5 opacity-60" strokeWidth={1.5} />
                      <p className="text-[10px] leading-relaxed">
                        {isGroupItem(item)
                          ? '组合卡片内容仅主人可见'
                          : '卡片内容仅主人可见'}
                      </p>
                    </div>
                  </section>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl px-6 py-16 text-center text-sm text-fg-subtle">
            主人还没有在这个工具页添加卡片
          </div>
        )}

        <footer className="mt-10 text-center text-[10px] tracking-[0.18em] text-fg-subtle">
          {data.displayName} · 由扉页 Flyleaf 分享 · 工具布局实时来自云端
        </footer>
      </main>
    </div>
  )
}

export function PublicPage({
  slug,
  view = 'home',
}: {
  slug: string
  view?: 'home' | 'tools'
}) {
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
      {view === 'tools' ? (
        <PublicTools data={data} slug={slug} />
      ) : (
        <PublicHome data={data} slug={slug} />
      )}
    </AppProvider>
  )
}
