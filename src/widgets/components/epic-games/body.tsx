import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Gamepad2, RefreshCw } from 'lucide-react'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { fetchSixtyJson } from '@/lib/api/sixty'
import {
  epicDeadlineLabel,
  epicEndpoint,
  normalizeEpicGames,
  type EpicGame,
} from '@/lib/api/epic'
import { useCardViewport } from '@/widgets/kit/viewport'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { CardTabs } from '@/components/CardTabs'
import { useWidgetI18n } from '@/lib/i18n'
import zhCNMessages from './i18n/zh-CN'

type EpicTabId = 'free' | 'upcoming'

function GameCover({ game, dense }: { game: EpicGame; dense: boolean }) {
  const [failed, setFailed] = useState(false)

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-accent/25 to-accent/5 font-semibold text-accent',
        dense ? 'size-9 text-xs' : 'h-[52px] w-[74px] text-sm',
      )}
    >
      {game.cover && !failed ? (
        <img
          src={game.cover}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        game.title.slice(0, 1)
      )}
    </span>
  )
}

function EpicSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex animate-pulse items-center gap-2.5 py-0.5">
          <span className="h-[52px] w-[74px] shrink-0 rounded-lg bg-tile" />
          <span className="min-w-0 flex-1 space-y-2">
            <span
              className="block h-3 rounded bg-tile"
              style={{ width: `${84 - index * 8}%` }}
            />
            <span className="block h-2 w-2/3 rounded bg-tile/70" />
            <span className="block h-2 w-1/3 rounded bg-tile/60" />
          </span>
        </div>
      ))}
    </div>
  )
}

function GameRow({
  game,
  dense,
  showDescription,
  t,
  locale,
}: {
  game: EpicGame
  dense: boolean
  showDescription: boolean
  t: ReturnType<typeof useWidgetI18n<typeof zhCNMessages>>['t']
  locale: string
}) {
  const content = (
    <>
      {dense ? null : <GameCover game={game} dense={false} />}
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            className={cn(
              'min-w-0 flex-1 truncate font-medium text-fg transition-colors group-hover:text-accent',
              dense ? 'text-[11.5px]' : 'text-[12.5px]',
            )}
          >
            {game.title}
          </span>
          <span
            className={cn(
              'shrink-0 rounded-full px-1.5 py-px text-[9px] font-semibold',
              game.isFreeNow
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'bg-accent/15 text-accent',
            )}
          >
            {game.isFreeNow ? t('states.free') : t('states.announced')}
          </span>
        </span>
        {!dense && game.seller ? (
          <span className="mt-0.5 block truncate text-[10px] text-fg-subtle">
            {game.seller}
          </span>
        ) : null}
        {showDescription && game.description ? (
          <span className="mt-0.5 line-clamp-1 text-[10px] leading-relaxed text-fg-subtle/80">
            {game.description}
          </span>
        ) : null}
        <span className="mt-1 flex min-w-0 items-center gap-2 text-[10px] text-fg-subtle">
          <span className="shrink-0 truncate">
            {epicDeadlineLabel(game, locale, (key, params) => t(`deadline.${key}`, params))}
          </span>
          {game.originalPriceDesc ? (
            <span className="shrink-0 text-fg-subtle line-through decoration-fg-subtle/60">
              {game.originalPriceDesc}
            </span>
          ) : null}
        </span>
      </span>
      {game.link ? (
        <ExternalLink className="size-3.5 shrink-0 text-fg-subtle opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
      ) : null}
    </>
  )

  const className = cn(
    'group flex items-center gap-2.5 rounded-xl px-1.5 transition-colors duration-200',
    dense ? 'py-1' : 'py-1.5',
    game.link ? 'hover:bg-tile/60' : 'cursor-default',
  )

  if (!game.link) {
    return <div className={className}>{content}</div>
  }

  return (
    <a
      href={game.link}
      target="_blank"
      rel="noreferrer noopener"
      title={game.description ?? game.title}
      className={className}
    >
      {content}
    </a>
  )
}

export default function EpicGamesBody() {
  const { t, locale } = useWidgetI18n<typeof zhCNMessages>('epic-games')
  const { settings } = useApp()
  const api = settings.quote?.api
  const { width, height } = useCardViewport()
  const [activeTab, setActiveTab] = useState<EpicTabId>('free')
  const [games, setGames] = useState<EpicGame[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const generationRef = useRef(0)
  const autoSwitchedRef = useRef(false)

  const dense = height > 0 && height < 170
  const roomy = height >= 260
  const narrow = width > 0 && width < 250

  useEffect(() => {
    const generation = ++generationRef.current
    autoSwitchedRef.current = false
    setLoading(true)
    setError(false)

    fetchSixtyJson<unknown>(epicEndpoint(api))
      .then((data) => {
        if (generationRef.current !== generation) return
        setGames(normalizeEpicGames(data))
        setLoading(false)
      })
      .catch(() => {
        if (generationRef.current !== generation) return
        setError(true)
        setLoading(false)
      })
  }, [api, reloadKey])

  const freeGames = games.filter((game) => game.isFreeNow)
  const upcomingGames = games.filter((game) => !game.isFreeNow)

  useEffect(() => {
    if (loading || autoSwitchedRef.current) return
    autoSwitchedRef.current = true
    if (freeGames.length === 0 && upcomingGames.length > 0) setActiveTab('upcoming')
  }, [freeGames.length, loading, upcomingGames.length])

  const visibleGames = activeTab === 'free' ? freeGames : upcomingGames
  const counts: Record<EpicTabId, number> = {
    free: freeGames.length,
    upcoming: upcomingGames.length,
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center gap-1.5">
        <CardTabs
          value={activeTab}
          options={(['free', 'upcoming'] as const).map((id) => ({
            value: id,
            label: t(`tabs.${id}`),
            hint: !loading && !error ? String(counts[id]) : undefined,
          }))}
          onChange={setActiveTab}
          label={t('meta.title')}
          className="min-w-0 shrink"
        />
        <WidgetRefreshButton
          onRefresh={() => setReloadKey((key) => key + 1)}
          loading={loading}
          label={t('actions.refresh')}
          className="ml-auto"
        />
      </div>

      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        {loading && games.length === 0 ? (
          <EpicSkeleton />
        ) : error && games.length === 0 ? (
          <div className="flex h-full min-h-[96px] flex-col items-center justify-center gap-2 text-center">
            <p className="text-xs text-fg-subtle">{t('states.error')}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-tile/60 px-2.5 py-1 text-[11px] text-fg-muted transition hover:text-fg"
            >
              <RefreshCw className="size-3" />
              {t('states.retry')}
            </button>
          </div>
        ) : visibleGames.length === 0 ? (
          <div className="flex h-full min-h-[96px] flex-col items-center justify-center gap-1.5 text-center">
            <Gamepad2 className="size-4 text-fg-subtle" />
            <p className="text-xs text-fg-subtle">
              {activeTab === 'free' ? t('states.noFree') : t('states.noUpcoming')}
            </p>
          </div>
        ) : (
          <ol className="space-y-0.5">
            {visibleGames.map((game, index) => (
              <li
                key={`${activeTab}-${game.id}`}
                className="animate-list-in"
                style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}
              >
                <GameRow
                  game={game}
                  dense={dense || narrow}
                  showDescription={roomy && !narrow && !dense}
                  t={t}
                  locale={locale}
                />
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

