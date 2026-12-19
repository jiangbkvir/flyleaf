import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, Star } from 'lucide-react'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { fetchSixtyJson } from '@/lib/api/sixty'
import {
  DOUBAN_TABS,
  doubanEndpoint,
  formatDoubanRatingCount,
  normalizeDoubanMovies,
  type DoubanMovie,
  type DoubanTabId,
} from '@/lib/api/douban'
import { useCardViewport } from '@/widgets/kit/viewport'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { CardTabs } from '@/components/CardTabs'
import { useWidgetI18n } from '@/lib/i18n'
import zhCNMessages from './i18n/zh-CN'

const DOUBAN_TAB_KEYS = {
  movie: 'movie',
  'tv-chinese': 'tvChinese',
  'tv-global': 'tvGlobal',
  'show-chinese': 'showChinese',
  'show-global': 'showGlobal',
} as const

interface DoubanTabState {
  loading: boolean
  error: boolean
  items: DoubanMovie[]
}

function createStates(): Record<DoubanTabId, DoubanTabState> {
  const empty = (): DoubanTabState => ({ loading: false, error: false, items: [] })
  return {
    movie: empty(),
    'tv-chinese': empty(),
    'tv-global': empty(),
    'show-chinese': empty(),
    'show-global': empty(),
  }
}

function MoviePoster({
  movie,
  dense,
}: {
  movie: DoubanMovie
  dense: boolean
}) {
  const sources = [movie.cover, movie.coverFallback].filter(
    (source): source is string => Boolean(source),
  )
  const [sourceIndex, setSourceIndex] = useState(0)
  const source = sources[sourceIndex]

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-accent/25 to-accent/5 font-medium text-accent',
        dense ? 'h-9 w-6' : 'h-12 w-8',
        dense ? 'text-[10px]' : 'text-[13px]',
      )}
    >
      {source ? (
        <img
          src={source}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setSourceIndex((current) => current + 1)}
        />
      ) : (
        movie.title.slice(0, 1)
      )}
    </span>
  )
}

function DoubanSkeleton({ dense }: { dense: boolean }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: dense ? 5 : 6 }).map((_, index) => (
        <div key={index} className="flex animate-pulse items-center gap-2.5 py-0.5">
          <span className="h-3 w-3 shrink-0 rounded bg-tile" />
          {dense ? null : <span className="h-10 w-7 shrink-0 rounded-md bg-tile" />}
          <span className="min-w-0 flex-1 space-y-1.5">
            <span
              className="block h-3 rounded bg-tile"
              style={{ width: `${86 - index * 7}%` }}
            />
            <span className="block h-2 w-1/2 rounded bg-tile/70" />
          </span>
        </div>
      ))}
    </div>
  )
}

export default function DoubanBody() {
  const { t, locale } = useWidgetI18n<typeof zhCNMessages>('douban')
  const { settings } = useApp()
  const api = settings.quote?.api
  const { width, height } = useCardViewport()
  const [activeTab, setActiveTab] = useState<DoubanTabId>('movie')
  const [states, setStates] = useState<Record<DoubanTabId, DoubanTabState>>(createStates)
  const generationRef = useRef(0)
  const sequenceRef = useRef(0)
  const loadedRef = useRef(new Set<string>())
  const inflightRef = useRef(new Set<string>())
  const tokensRef = useRef(new Map<string, number>())

  const dense = height > 0 && height < 190
  const narrow = width > 0 && width < 250

  useEffect(() => {
    generationRef.current += 1
    loadedRef.current.clear()
    inflightRef.current.clear()
    tokensRef.current.clear()
    setStates(createStates())
  }, [api])

  const load = useCallback(
    (tabId: DoubanTabId, force = false) => {
      const tab = DOUBAN_TABS.find((item) => item.id === tabId)
      if (!tab) return
      const key = `${generationRef.current}:${tabId}`
      if (!force && (loadedRef.current.has(key) || inflightRef.current.has(key))) return

      const token = ++sequenceRef.current
      tokensRef.current.set(key, token)
      inflightRef.current.add(key)
      setStates((current) => ({
        ...current,
        [tabId]: { loading: true, error: false, items: current[tabId]?.items ?? [] },
      }))

      fetchSixtyJson<unknown>(doubanEndpoint(api, tab))
        .then((data) => {
          if (tokensRef.current.get(key) !== token) return
          tokensRef.current.delete(key)
          inflightRef.current.delete(key)
          loadedRef.current.add(key)
          setStates((current) => ({
            ...current,
            [tabId]: { loading: false, error: false, items: normalizeDoubanMovies(data) },
          }))
        })
        .catch(() => {
          if (tokensRef.current.get(key) !== token) return
          tokensRef.current.delete(key)
          inflightRef.current.delete(key)
          setStates((current) => ({
            ...current,
            [tabId]: {
              loading: false,
              error: true,
              items: current[tabId]?.items ?? [],
            },
          }))
        })
    },
    [api],
  )

  useEffect(() => {
    load(activeTab)
  }, [activeTab, load])

  const state = states[activeTab]

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center gap-1.5">
        <CardTabs
          value={activeTab}
          options={DOUBAN_TABS.map((tab) => ({ value: tab.id, label: t(`tabs.${DOUBAN_TAB_KEYS[tab.id]}`) }))}
          onChange={setActiveTab}
          label={t('meta.title')}
          className="min-w-0 shrink"
        />
        <WidgetRefreshButton
          onRefresh={() => load(activeTab, true)}
          loading={state.loading}
          label={t('actions.refresh')}
          className="ml-auto"
        />
      </div>

      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        {state.loading && state.items.length === 0 ? (
          <DoubanSkeleton dense={dense} />
        ) : state.error && state.items.length === 0 ? (
          <div className="flex h-full min-h-[96px] flex-col items-center justify-center gap-2 text-center">
            <p className="text-xs text-fg-subtle">{t('states.error')}</p>
            <button
              type="button"
              onClick={() => load(activeTab, true)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-tile/60 px-2.5 py-1 text-[11px] text-fg-muted transition hover:text-fg"
            >
              <RefreshCw className="size-3" />
              {t('states.retry')}
            </button>
          </div>
        ) : state.items.length === 0 ? (
          <div className="flex h-full min-h-[96px] items-center justify-center text-center text-xs text-fg-subtle">
            {t('states.empty')}
          </div>
        ) : (
          <ol className="space-y-0.5">
            {state.items.map((movie, index) => (
              <li
                key={`${activeTab}-${movie.id}`}
                className="animate-list-in"
                style={{ animationDelay: `${Math.min(index * 34, 340)}ms` }}
              >
                <a
                  href={movie.url}
                  target={movie.url ? '_blank' : undefined}
                  rel={movie.url ? 'noreferrer noopener' : undefined}
                  title={movie.description ?? movie.title}
                  className={cn(
                    'group flex items-center gap-2.5 rounded-xl px-1.5 transition-colors duration-200',
                    dense ? 'py-1' : 'py-1.5',
                    movie.url ? 'hover:bg-tile/60' : 'cursor-default',
                  )}
                >
                  <span
                    className={cn(
                      'w-3.5 shrink-0 text-center font-mono text-[10px] tabular-nums',
                      index < 3 ? 'font-semibold text-accent' : 'text-fg-subtle',
                    )}
                  >
                    {movie.rank}
                  </span>
                  {dense ? null : <MoviePoster movie={movie} dense={narrow} />}
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate text-fg transition-colors group-hover:text-accent',
                          dense ? 'text-[11.5px]' : 'text-[12.5px]',
                        )}
                      >
                        {movie.title}
                      </span>
                      {movie.rating ? (
                        <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold tabular-nums text-amber-500">
                          <Star className="size-2.5 fill-current" strokeWidth={0} />
                          {movie.rating.toFixed(1)}
                        </span>
                      ) : null}
                    </span>
                    {!dense && movie.subtitle ? (
                      <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[9.5px] text-fg-subtle">
                        <span className="min-w-0 flex-1 truncate">{movie.subtitle}</span>
                        {movie.ratingCount ? (
                          <span className="shrink-0 tabular-nums">
                            {t('ratingCount', { count: formatDoubanRatingCount(movie.ratingCount, locale) })}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

