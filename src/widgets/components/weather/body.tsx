import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ChevronDown,
  CloudSun,
  Droplets,
  Gauge,
  Leaf,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { fetchSixtyJson } from '@/lib/api/sixty'
import { cn } from '@/lib/utils'
import { useWidgetI18n } from '@/lib/i18n'
import {
  WEATHER_CITY_PRESETS,
  formatWeatherDay,
  formatWeatherHour,
  formatWeatherTemperature,
  formatWeatherUpdated,
  normalizeWeather,
  normalizeWeatherCity,
  normalizeWeatherForecast,
  pickUpcomingHours,
  weatherAirQualityKey,
  weatherAirQualityLevelKey,
  weatherAqiTone,
  weatherCityPresetIndex,
  weatherConditionKey,
  weatherEndpoint,
  weatherForecastEndpoint,
  weatherGradient,
  weatherLifeIndexKey,
  weatherLifeIndexLevelKey,
  type WeatherForecast,
  type WeatherLifeIndex,
  type WeatherNow,
} from '@/lib/api/weather'
import { useApp } from '@/store/app-store'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { WidgetRefreshButton } from '@/widgets/kit/refresh-button'
import { hasLocateAttempted, locateCityFromPosition, markLocateAttempted } from './locate'
import { Metric, WeatherIcon, WeatherSkeleton } from './parts'
import zhCNMessages from './i18n/zh-CN'

type WeatherTranslate = ReturnType<
  typeof useWidgetI18n<typeof zhCNMessages>
>['t']

function conditionLabel(
  value: string,
  locale: string,
  t: WeatherTranslate,
): string {
  const key = weatherConditionKey(value)
  if (key) return t(`conditions.${key}` as Parameters<typeof t>[0])
  if (locale === 'zh-CN' || locale === 'zh-TW') return value
  return t('conditions.unknown')
}

function airQualityLabel(
  quality: string,
  level: number | null,
  locale: string,
  t: WeatherTranslate,
): string {
  const key = weatherAirQualityKey(quality) ?? weatherAirQualityLevelKey(level)
  if (key) return t(`airQuality.${key}` as Parameters<typeof t>[0])
  if (locale === 'zh-CN' || locale === 'zh-TW') return quality
  return t('airQuality.unknown')
}

function lifeIndexView(
  item: WeatherLifeIndex,
  locale: string,
  t: WeatherTranslate,
) {
  const nameKey = weatherLifeIndexKey(item.key || item.name)
  const levelKey = weatherLifeIndexLevelKey(item.level)
  const name = nameKey
    ? t(`lifeIndices.names.${nameKey}` as Parameters<typeof t>[0])
    : locale === 'zh-CN'
      ? item.name
      : t('lifeIndices.names.other' as Parameters<typeof t>[0])
  const level = levelKey
    ? t(`lifeIndices.levels.${levelKey}` as Parameters<typeof t>[0])
    : locale === 'zh-CN'
      ? item.level
      : ''
  const description =
    locale === 'zh-CN'
      ? item.description
      : level
        ? t('lifeIndices.genericDescription', { name, level })
        : t('lifeIndices.genericDescriptionNoLevel', { name })
  return { name, level, description }
}

export default function WeatherBody() {
  const { t, locale } = useWidgetI18n<typeof zhCNMessages>('weather')
  const { settings } = useApp()
  const api = settings.quote?.api
  const { width, height } = useCardViewport()
  const { data: config, stored, update } = useWidgetCard({ city: '北京' })
  const { city } = config
  const [draft, setDraft] = useState(city)
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<WeatherNow | null>(null)
  const [forecast, setForecast] = useState<WeatherForecast | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [locating, setLocating] = useState(false)
  const requestRef = useRef(0)

  useEffect(() => {
    setDraft(city)
  }, [city])

  const tiny = (height > 0 && height < 140) || (width > 0 && width < 195)
  const compact = !tiny && ((height > 0 && height < 220) || (width > 0 && width < 270))
  const wideShort = !tiny && width >= 520 && height >= 165 && height < 240
  const showAllMetrics = !compact || wideShort
  const showDaily = !compact && height >= 240
  const showSun = !compact && height >= 270
  const showHourly = !tiny && width >= 420 && (height >= 350 || wideShort)
  const showLife = !compact && width >= 480 && height >= 440
  const denseStack = height > 0 && height < 350

  const load = useCallback(
    async (silent = false) => {
      const requestId = ++requestRef.current
      if (!silent) setLoading(true)
      setError(false)
      try {
        const [weatherRaw, forecastRaw] = await Promise.all([
          fetchSixtyJson<unknown>(weatherEndpoint(api, city)),
          fetchSixtyJson<unknown>(weatherForecastEndpoint(api, city, 7)).catch(() => null),
        ])
        if (requestId !== requestRef.current) return
        const current = normalizeWeather(
          weatherRaw,
          t('conditions.unknown'),
        )
        if (current.error) {
          setData(null)
          setForecast(null)
          setError(true)
          return
        }
        setData(current)
        setForecast(forecastRaw === null ? null : normalizeWeatherForecast(forecastRaw))
      } catch {
        if (requestId !== requestRef.current) return
        setData(null)
        setForecast(null)
        setError(true)
      } finally {
        if (requestId === requestRef.current) setLoading(false)
      }
    },
    [api, city, t],
  )

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const timer = window.setInterval(() => {
      void load(true)
    }, 10 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [load])

  const applyCity = useCallback(
    (next: string) => {
      const normalized = normalizeWeatherCity(next)
      setDraft(normalized)
      update({ city: normalized })
      setData(null)
      setForecast(null)
      setError(false)
      setLoading(true)
      setOpen(false)
    },
    [update],
  )

  useEffect(() => {
    if (stored.city || hasLocateAttempted()) return
    markLocateAttempted()
    let cancelled = false
    void locateCityFromPosition(locale)
      .then((found) => {
        if (!cancelled && found && !stored.city) applyCity(found)
      })
      .catch(() => {
        // Keep the default city when auto-locate fails.
      })
    return () => {
      cancelled = true
    }
  }, [applyCity, locale, stored.city])

  async function handleLocate() {
    setLocating(true)
    try {
      const found = await locateCityFromPosition(locale)
      if (found) {
        applyCity(found)
        const presetIndex = weatherCityPresetIndex(found)
        toast.success(
          t('states.cityChanged', {
            city:
              presetIndex >= 0
                ? t(
                    `cities.city${presetIndex + 1}` as Parameters<typeof t>[0],
                  )
                : found,
          }),
        )
      } else {
        toast.error(t('states.locationUnavailable'))
      }
    } catch {
      toast.error(t('states.locationFailed'))
    } finally {
      setLocating(false)
    }
  }

  function handleCitySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    applyCity(draft)
  }

  const displayCity = data?.location.city || data?.location.name || city
  const cityPreset = weatherCityPresetIndex(displayCity)
  const displayCityLabel =
    cityPreset >= 0
      ? t(`cities.city${cityPreset + 1}` as Parameters<typeof t>[0])
      : displayCity
  const updateLabel = formatWeatherUpdated(data?.updatedAt, data?.updated, locale)
  const gradient = data ? weatherGradient(data.colors) : undefined
  const today = forecast?.daily[0]
  const daily = forecast?.daily.slice(0, 5) ?? []
  const hours = forecast ? pickUpcomingHours(forecast.hourly) : []
  const currentCondition = data
    ? conditionLabel(data.condition, locale, t)
    : ''
  const currentAirQuality = data?.airQuality
    ? airQualityLabel(
        data.airQuality.quality,
        data.airQuality.level,
        locale,
        t,
      )
    : ''

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            if (next) setDraft(city)
          }}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex min-w-0 items-center gap-1 rounded-full bg-tile/50 px-2 py-1 text-[11px] font-medium text-fg-muted transition hover:bg-tile hover:text-fg"
            >
              <MapPin className="size-3 shrink-0 text-accent" />
              <span className="truncate">{displayCityLabel}</span>
              <ChevronDown className="size-3 shrink-0 text-fg-subtle" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <form onSubmit={handleCitySubmit} className="space-y-2">
              <label className="block text-[11px] font-medium text-fg-muted" htmlFor="weather-city">
                {t('fields.city')}
              </label>
              <div className="flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-field px-2">
                <Search className="size-3.5 shrink-0 text-fg-subtle" />
                <input
                  id="weather-city"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={t('fields.cityPlaceholder')}
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-xs text-fg outline-none placeholder:text-fg-subtle"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-accent transition hover:bg-accent/10"
                >
                  {t('actions.confirm')}
                </button>
              </div>
            </form>
            <div className="mt-2 flex flex-wrap gap-1">
              {WEATHER_CITY_PRESETS.map((preset, index) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyCity(preset)}
                  className={cn(
                    'rounded-full px-2 py-1 text-[11px] transition',
                    preset === city
                      ? 'bg-accent/15 text-accent'
                      : 'bg-tile/50 text-fg-subtle hover:bg-tile hover:text-fg',
                  )}
                >
                  {t(`cities.city${index + 1}` as Parameters<typeof t>[0])}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleLocate()}
              disabled={locating}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-tile/60 px-2 py-1.5 text-[11px] font-medium text-fg-muted transition hover:bg-tile hover:text-fg disabled:opacity-60"
            >
              <LocateFixed className={cn('size-3.5', locating && 'animate-spin')} />
              {locating ? t('states.locating') : t('actions.useLocation')}
            </button>
          </PopoverContent>
        </Popover>

        <div className="flex shrink-0 items-center gap-1">
          {!tiny && updateLabel ? (
            <span className="text-[9px] tabular-nums text-fg-subtle">{t('states.updated', { time: updateLabel })}</span>
          ) : null}
          <WidgetRefreshButton
            onRefresh={() => void load()}
            loading={loading}
            label={t('actions.refresh')}
          />
        </div>
      </div>

      {loading && !data ? (
        <WeatherSkeleton tiny={tiny} />
      ) : error && !data ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center">
          <CloudSun className="size-7 text-fg-subtle" />
          <p className="text-xs text-fg-subtle">
            {t('states.loadFailed')}
          </p>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-tile/60 px-2.5 py-1 text-[11px] text-fg-muted transition hover:text-fg"
          >
            <RefreshCw className="size-3" />
            {t('actions.retry')}
          </button>
        </div>
      ) : data ? (
        <div
          className={cn(
            'no-scrollbar -mr-1 min-h-0 flex-1 overflow-y-auto pr-1',
            denseStack ? 'space-y-[5px]' : 'space-y-2',
          )}
        >
          <div
            className={cn(
              'grid',
              wideShort
                ? 'grid-cols-[minmax(0,1.5fr)_minmax(210px,1fr)] items-stretch gap-1.5'
                : 'gap-2',
            )}
          >
            <div
              className={cn(
                'relative flex items-center overflow-hidden rounded-2xl text-white',
                tiny ? 'gap-2 px-2.5 py-1' : 'gap-3 px-3 py-3',
              )}
              style={
                gradient
                  ? { backgroundImage: gradient }
                  : {
                      backgroundImage: 'linear-gradient(135deg, var(--accent), var(--accent))',
                    }
              }
            >
              <span className="pointer-events-none absolute inset-0 bg-black/10" />
              <span className="relative flex shrink-0 items-center justify-center">
                <WeatherIcon src={data.icon} className={tiny ? 'size-9' : 'size-14'} />
              </span>
              <div className="relative min-w-0 flex-1">
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <span
                    className={cn(
                      'truncate font-[350] leading-none tracking-[-0.04em] tabular-nums',
                      tiny ? 'text-[30px]' : compact ? 'text-[40px]' : 'text-[48px]',
                    )}
                  >
                    {formatWeatherTemperature(data.temperature)}
                  </span>
                  {!tiny ? (
                    <span className="truncate text-[12px] font-medium text-white/90">
                      {currentCondition}
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] text-white/80">
                  {tiny ? (
                    <span className="truncate">{currentCondition}</span>
                  ) : today ? (
                    <span className="truncate">
                      {t('labels.high')} {formatWeatherTemperature(today.maxTemperature)} · {t('labels.low')}{' '}
                      {formatWeatherTemperature(today.minTemperature)}
                    </span>
                  ) : (
                    <span className="truncate">
                      {locale === 'zh-CN' || locale === 'zh-TW'
                        ? data.location.province || t('labels.currentWeather')
                        : t('labels.currentWeather')}
                    </span>
                  )}
                  {!tiny && data.airQuality ? (
                    <>
                      <span className="shrink-0 opacity-60">·</span>
                      <span className="shrink-0">
                        {t('labels.air')} {currentAirQuality}
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            </div>

            {!tiny ? (
              <div
                className={cn(
                  'grid content-start gap-1.5',
                  wideShort || compact ? 'grid-cols-2' : 'grid-cols-4',
                )}
              >
                <Metric
                  icon={<Droplets className="size-3.5" />}
                  label={t('metrics.humidity')}
                  value={data.humidity === null ? '--' : `${Math.round(data.humidity)}%`}
                  dense={compact}
                />
                <Metric
                  icon={<Wind className="size-3.5" />}
                  label={
                    (locale === 'zh-CN' || locale === 'zh-TW')
                      ? data.windDirection || t('metrics.wind')
                      : t('metrics.wind')
                  }
                  value={data.windPower ? `${data.windPower} ${t('units.level')}` : '--'}
                  dense={compact}
                />
                {showAllMetrics ? (
                  <>
                    <Metric
                      icon={<Gauge className="size-3.5" />}
                      label={t('metrics.pressure')}
                      value={data.pressure === null ? '--' : `${Math.round(data.pressure)}`}
                      dense={compact}
                    />
                    <Metric
                      icon={<Leaf className="size-3.5" />}
                      label={t('metrics.airQuality')}
                      value={
                        data.airQuality
                          ? `${currentAirQuality} ${data.airQuality.aqi}`
                          : '--'
                      }
                      valueClassName={
                        data.airQuality
                          ? weatherAqiTone(data.airQuality.quality, data.airQuality.level)
                          : undefined
                      }
                      dense={compact}
                    />
                  </>
                ) : null}
              </div>
            ) : null}
          </div>

          {showDaily && daily.length > 0 ? (
            <div className="flex gap-1">
              {daily.map((day, index) => (
                <div
                  key={day.date}
                  className="animate-list-in flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg bg-tile/40 px-1 py-1.5"
                  style={{ animationDelay: `${index * 45}ms` }}
                >
                  <span className="text-[9px] text-fg-subtle">
                    {formatWeatherDay(day.date, index, locale, (key) => t(`days.${key}` as Parameters<typeof t>[0]))}
                  </span>
                  <WeatherIcon src={day.dayIcon} className="size-6 text-fg-subtle" />
                  <span className="whitespace-nowrap text-[10px] tabular-nums text-fg-muted">
                    {formatWeatherTemperature(day.maxTemperature)}
                    <span className="text-fg-subtle">
                      /{formatWeatherTemperature(day.minTemperature)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          {showSun && (data.sunrise || data.sunset) ? (
            <div className="flex items-center gap-2 rounded-lg bg-tile/40 px-2 py-1.5 text-[10px] text-fg-muted">
              <Sunrise className="size-3.5 shrink-0 text-amber-500" />
              <span className="tabular-nums">{data.sunrise ?? '--:--'}</span>
              <span className="text-fg-subtle">{t('labels.sunrise')}</span>
              <span className="mx-0.5 h-3 w-px bg-[var(--line)]" />
              <Sunset className="size-3.5 shrink-0 text-orange-400" />
              <span className="tabular-nums">{data.sunset ?? '--:--'}</span>
              <span className="text-fg-subtle">{t('labels.sunset')}</span>
            </div>
          ) : null}

          {showHourly && hours.length > 0 ? (
            <div
              className={cn(
                'no-scrollbar flex gap-1 overflow-x-auto',
                wideShort ? 'pb-0' : 'pb-0.5',
              )}
            >
              {hours.map((hour, index) => (
                <div
                  key={`${hour.datetime}-${index}`}
                  className={cn(
                    'animate-list-in flex w-12 shrink-0 flex-col items-center gap-0.5 rounded-lg bg-tile/40',
                    wideShort ? 'py-1' : 'py-1.5',
                  )}
                  style={{ animationDelay: `${index * 35}ms` }}
                >
                  <span className="text-[9px] tabular-nums text-fg-subtle">
                    {formatWeatherHour(hour.datetime, t('units.hour'))}
                  </span>
                  <WeatherIcon src={hour.icon} className="size-5 text-fg-subtle" />
                  <span className="text-[10px] tabular-nums text-fg-muted">
                    {formatWeatherTemperature(hour.temperature)}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          {showLife && data.lifeIndices.length > 0 ? (
            <div className="grid grid-cols-2 gap-1.5">
              {data.lifeIndices.slice(0, 4).map((item) => (
                (() => {
                  const view = lifeIndexView(item, locale, t)
                  return (
                    <div
                      key={item.key || item.name}
                      className="rounded-lg bg-tile/40 px-2 py-1.5"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="truncate text-fg-muted">{view.name}</span>
                        <span className="shrink-0 font-medium text-accent">
                          {view.level}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[9px] leading-relaxed text-fg-subtle">
                        {view.description}
                      </p>
                    </div>
                  )
                })()
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
