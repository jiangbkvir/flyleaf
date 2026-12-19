import { useEffect, useState } from 'react'
import { Home, LockKeyhole } from 'lucide-react'
import { BackgroundLayer } from '@/features/wallpaper'
import { Header } from '@/features/header'
import { MotionIconLink } from '@/components/motion/MotionIconControl'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { cardTypeOf, isGroupItem } from '@/lib/model/tools/layout'
import { getWidget } from '@/widgets/registry'
import type { PublicProfile } from '@/types'
import { useI18n } from '@/lib/i18n'
import { widgetTitle } from '@/widgets/i18n/meta'
import { pageLabel } from '@/lib/model/tools/page-label'

export function PublicTools({ data, slug }: { data: PublicProfile; slug: string }) {
  const { tools } = useApp()
  const i18n = useI18n()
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
          <MotionIconLink
            href={`/u/${slug}`}
            effect="nudge"
            className="glass-tile flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-fg-muted transition-colors hover:text-fg"
            icon={<Home className="size-3.5" />}
          >
            {i18n.t('public.backHome')}
          </MotionIconLink>
        }
      />

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-24 sm:px-6 md:pt-28">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-fg-subtle">
              {i18n.t('public.toolsTitle', { name: data.displayName })}
            </p>
            <h1 className="mt-1.5 text-lg font-semibold tracking-wide text-fg">
              {i18n.t('public.toolsDescription')}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-tile/60 px-3 py-1.5 text-[11px] text-fg-subtle backdrop-blur">
            <LockKeyhole className="size-3.5" />
            {i18n.t('public.readOnly')}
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
                {pageLabel(page, index, i18n)}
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
                        {widgetTitle(i18n, activeMeta.id)}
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
                                {widgetTitle(i18n, childMeta.id)}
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
                          ? i18n.t('public.hiddenGroup')
                          : i18n.t('public.hiddenCard')}
                      </p>
                    </div>
                  </section>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl px-6 py-16 text-center text-sm text-fg-subtle">
            {i18n.t('public.emptyTools')}
          </div>
        )}

        <footer className="mt-10 text-center text-[10px] tracking-[0.18em] text-fg-subtle">
          {i18n.t('public.toolsFooter', { name: data.displayName })}
        </footer>
      </main>
    </div>
  )
}
