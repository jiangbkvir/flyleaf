import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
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
import { fetchSixtyJson } from '@/lib/sixty'
import { cn } from '@/lib/utils'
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
  weatherAqiTone,
  weatherEndpoint,
  weatherForecastEndpoint,
  weatherGradient,
  type WeatherForecast,
  type WeatherNow,
} from '@/lib/weather'
import { useApp } from '@/store/app-store'
import { useCardViewport } from './card-size'
import { useToolCardData } from './tool-card-context'

const WEATHER_LOCATE_KEY = 'flyleaf.weather-locate-attempted'

function hasLocateAttempted(): boolean {
  try {
    return window.sessionStorage.getItem(WEATHER_LOCATE_KEY) === '1'
  } catch {
    return false
  }
}

function markLocateAttempted() {
  try {
    window.sessionStorage.setItem(WEATHER_LOCATE_KEY, '1')
  } catch {
    // 忽略存储异常
  }
}

async function locateCityFromPosition(): Promise<string | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return null
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 8000,
      maximumAge: 10 * 60 * 1000,
    })
  })
  const { latitude, longitude } = position.coords
  const response = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=zh`,
  )
  if (!response.ok) return null
  const payload = (await response.json()) as {
    city?: unknown
    locality?: unknown
    principalSubdivision?: unknown
  }
  for (const value of [payload.city, payload.locality, payload.principalSubdivision]) {
    if (typeof value === 'string' && value.trim()) return normalizeWeatherCity(value)
  }
  return null
}

function Metric({
  icon,
  label,
  value,
  valueClassName,
  dense = false,
}: {
  icon: ReactNode
  label: string
  value: string
  valueClassName?: string
  dense?: boolean
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-1.5 rounded-lg bg-tile/40 px-2',
        dense ? 'py-1' : 'py-1.5',
      )}
    >
      <span className="shrink-0 text-fg-subtle">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[9px] leading-tight text-fg-subtle">{label}</span>
        <span
          className={cn(
            'block truncate text-[11px] font-medium leading-tight text-fg-muted',
            valueClassName,
          )}
        >
          {value}
        </span>
      </span>
    </div>
  )
}

function WeatherSkeleton({ tiny }: { tiny: boolean }) {
  return (
    <div className="flex h-full min-h-0 animate-pulse flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="h-5 w-24 rounded-full bg-tile" />
        <span className="h-4 w-12 rounded bg-tile/70" />
      </div>
      <div
        className={cn(
          'flex items-center gap-3 rounded-2xl bg-tile/70',
          tiny ? 'px-2.5 py-2' : 'px-3 py-3',
        )}
      >
        <span className={cn('rounded-full bg-tile', tiny ? 'size-8' : 'size-12')} />
        <span className="min-w-0 flex-1 space-y-2">
          <span className="block h-6 w-20 rounded bg-tile" />
          <span className="block h-2 w-14 rounded bg-tile/70" />
        </span>
      </div>
      {tiny ? null : (
        <div className="grid grid-cols-2 gap-1.5">
          <span className="h-11 rounded-lg bg-tile/60" />
          <span className="h-11 rounded-lg bg-tile/60" />
        </div>
      )}
    </div>
  )
}

function WeatherIcon({
  src,
  className,
}: {
  src?: string
  className: string
}) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return <CloudSun className={className} strokeWidth={1.4} />
  }

  return (
    <img
      src={src}
      alt=""
      className={cn('object-contain', className)}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}

export function WeatherBody() {
  const { settings } = useApp()
  const api = settings.quote?.api
  const { width, height } = useCardViewport()
  const { data: config, stored, update } = useToolCardData({ city: '北京' })
  const { city } = config
  const [draft, setDraft] = useState(city)
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<WeatherNow | null>(null)
  const [forecast, setForecast] = useState<WeatherForecast | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [errorText, setErrorText] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
  const requestRef = useRef(0)

  useEffect(() => {
    setDraft(city)
  }, [city])

  const tiny = (height > 0 && height < 140) || (width > 0 && width < 195)
  const compact =
    !tiny && ((height > 0 && height < 220) || (width > 0 && width < 270))
  const wideShort =
    !tiny &&
    width >= 520 &&
    height >= 165 &&
    height < 240
  const showAllMetrics = !compact || wideShort
  const showDaily = !compact && height >= 240
  const showSun = !compact && height >= 270
  const showHourly =
    !tiny && width >= 420 && (height >= 350 || wideShort)
  const showLife = !compact && width >= 480 && height >= 440
  const denseStack = height > 0 && height < 350

  const load = useCallback(
    async (silent = false) => {
      const requestId = ++requestRef.current
      if (!silent) setLoading(true)
      setError(false)
      setErrorText(null)
      try {
        const [weatherRaw, forecastRaw] = await Promise.all([
          fetchSixtyJson<unknown>(weatherEndpoint(api, city)),
          fetchSixtyJson<unknown>(weatherForecastEndpoint(api, city, 7)).catch(
            () => null,
          ),
        ])
        if (requestId !== requestRef.current) return
        const current = normalizeWeather(weatherRaw)
        if (current.error) {
          setData(null)
          setForecast(null)
          setError(true)
          setErrorText(current.error)
          return
        }
        setData(current)
        setForecast(forecastRaw === null ? null : normalizeWeatherForecast(forecastRaw))
      } catch {
        if (requestId !== requestRef.current) return
        setData(null)
        setForecast(null)
        setErrorText(null)
        setError(true)
      } finally {
        if (requestId === requestRef.current) setLoading(false)
      }
    },
    [api, city],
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

  const applyCity = useCallback((next: string) => {
    const normalized = normalizeWeatherCity(next)
    setDraft(normalized)
    update({ city: normalized })
    setData(null)
    setForecast(null)
    setError(false)
    setErrorText(null)
    setLoading(true)
    setOpen(false)
  }, [update])

  useEffect(() => {
    if (stored.city || hasLocateAttempted()) return
    markLocateAttempted()
    let cancelled = false
    void locateCityFromPosition()
      .then((found) => {
        if (!cancelled && found && !stored.city) applyCity(found)
      })
      .catch(() => {
        // 自动定位失败时保留默认城市
      })
    return () => {
      cancelled = true
    }
  }, [applyCity, stored.city])

  async function handleLocate() {
    setLocating(true)
    try {
      const found = await locateCityFromPosition()
      if (found) {
        applyCity(found)
        toast.success(`已切换到 ${found}`)
      } else {
        toast.error('无法获取当前位置，请手动选择城市')
      }
    } catch {
      toast.error('定位失败，请允许定位权限或手动选择城市')
    } finally {
      setLocating(false)
    }
  }

  function handleCitySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    applyCity(draft)
  }

  const displayCity =
    data?.location.city || data?.location.name || city
  const updateLabel = formatWeatherUpdated(data?.updatedAt, data?.updated)
  const gradient = data ? weatherGradient(data.colors) : undefined
  const today = forecast?.daily[0]
  const daily = forecast?.daily.slice(0, 5) ?? []
  const hours = forecast ? pickUpcomingHours(forecast.hourly) : []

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
              <span className="truncate">{displayCity}</span>
              <ChevronDown className="size-3 shrink-0 text-fg-subtle" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <form onSubmit={handleCitySubmit} className="space-y-2">
              <label className="block text-[11px] font-medium text-fg-muted" htmlFor="weather-city">
                切换城市
              </label>
              <div className="flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-field px-2">
                <Search className="size-3.5 shrink-0 text-fg-subtle" />
                <input
                  id="weather-city"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="输入城市，如 杭州"
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-xs text-fg outline-none placeholder:text-fg-subtle"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-accent transition hover:bg-accent/10"
                >
                  确定
                </button>
              </div>
            </form>
            <div className="mt-2 flex flex-wrap gap-1">
              {WEATHER_CITY_PRESETS.map((preset) => (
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
                  {preset}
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
              {locating ? '定位中…' : '使用当前位置'}
            </button>
          </PopoverContent>
        </Popover>

        <div className="flex shrink-0 items-center gap-1">
          {!tiny && updateLabel ? (
            <span className="text-[9px] tabular-nums text-fg-subtle">
              {updateLabel} 更新
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => void load()}
            aria-label="刷新天气"
            className="flex size-6 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
          >
            <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {loading && !data ? (
        <WeatherSkeleton tiny={tiny} />
      ) : error && !data ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center">
          <CloudSun className="size-7 text-fg-subtle" />
          <p className="text-xs text-fg-subtle">
            {errorText ?? '天气加载失败，请检查城市或 API 设置'}
          </p>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-tile/60 px-2.5 py-1 text-[11px] text-fg-muted transition hover:text-fg"
          >
            <RefreshCw className="size-3" />
            重试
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
                      backgroundImage:
                        'linear-gradient(135deg, var(--accent), var(--accent))',
                    }
              }
            >
              <span className="pointer-events-none absolute inset-0 bg-black/10" />
              <span className="relative flex shrink-0 items-center justify-center">
                <WeatherIcon
                  src={data.icon}
                  className={tiny ? 'size-9' : 'size-14'}
                />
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
                      {data.condition}
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] text-white/80">
                  {tiny ? (
                    <span className="truncate">{data.condition}</span>
                  ) : today ? (
                    <span className="truncate">
                      最高 {formatWeatherTemperature(today.maxTemperature)} · 最低{' '}
                      {formatWeatherTemperature(today.minTemperature)}
                    </span>
                  ) : (
                    <span className="truncate">{data.location.province || '实时天气'}</span>
                  )}
                  {!tiny && data.airQuality?.quality ? (
                    <>
                      <span className="shrink-0 opacity-60">·</span>
                      <span className="shrink-0">空气 {data.airQuality.quality}</span>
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
                  label="湿度"
                  value={data.humidity === null ? '--' : `${Math.round(data.humidity)}%`}
                  dense={compact}
                />
                <Metric
                  icon={<Wind className="size-3.5" />}
                  label={data.windDirection || '风力'}
                  value={data.windPower ? `${data.windPower} 级` : '--'}
                  dense={compact}
                />
                {showAllMetrics ? (
                  <>
                    <Metric
                      icon={<Gauge className="size-3.5" />}
                      label="气压 hPa"
                      value={data.pressure === null ? '--' : `${Math.round(data.pressure)}`}
                      dense={compact}
                    />
                    <Metric
                      icon={<Leaf className="size-3.5" />}
                      label="空气质量"
                      value={
                        data.airQuality
                          ? `${data.airQuality.quality} ${data.airQuality.aqi}`
                          : '--'
                      }
                      valueClassName={
                        data.airQuality
                          ? weatherAqiTone(
                              data.airQuality.quality,
                              data.airQuality.level,
                            )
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
                    {formatWeatherDay(day.date, index)}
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
              <span className="text-fg-subtle">日出</span>
              <span className="mx-0.5 h-3 w-px bg-[var(--line)]" />
              <Sunset className="size-3.5 shrink-0 text-orange-400" />
              <span className="tabular-nums">{data.sunset ?? '--:--'}</span>
              <span className="text-fg-subtle">日落</span>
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
                    {formatWeatherHour(hour.datetime)}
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
                <div key={item.key || item.name} className="rounded-lg bg-tile/40 px-2 py-1.5">
                  <div className="flex items-center justify-between gap-1 text-[10px]">
                    <span className="truncate text-fg-muted">{item.name}</span>
                    <span className="shrink-0 font-medium text-accent">{item.level}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[9px] leading-relaxed text-fg-subtle">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
