import { ChevronLeft, ChevronRight } from 'lucide-react'
import { SegmentedControl } from '@/components/SegmentedControl'
import { useClock } from '@/hooks/use-clock'
import {
  WORLD_CLOCK_CITIES,
  formatDayOffset,
  formatOffsetFromLocal,
  formatTimeParts,
  getCalendarDayOffset,
  getZonedTimeParts,
  type FormatTimeOptions,
  type WorldClockCity,
} from '@/lib/world-clock'
import { useApp } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { useCardViewport } from './card-size'
import { useToolCardData } from './tool-card-context'

type WorldClockView = 'focus' | 'list'

const VIEW_OPTIONS: Array<{ value: WorldClockView; label: string }> = [
  { value: 'focus', label: '聚焦' },
  { value: 'list', label: '列表' },
]

const WORLD_CLOCK_DEFAULTS: { view: WorldClockView; selectedId: string } = {
  view: 'focus',
  selectedId: WORLD_CLOCK_CITIES[0].id,
}

function CityClockCard({
  city,
  now,
  option,
  active = false,
  onClick,
  className,
  wide = false,
}: {
  city: WorldClockCity
  now: Date
  option: FormatTimeOptions
  active?: boolean
  onClick: () => void
  className?: string
  wide?: boolean
}) {
  const parts = getZonedTimeParts(now, city.timeZone)
  const time = parts ? formatTimeParts(parts, option) : { time: '--:--', period: '' }
  const day = formatDayOffset(getCalendarDayOffset(now, city.timeZone))
  const offset = formatOffsetFromLocal(now, city.timeZone)

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-h-[72px] min-w-0 rounded-xl border px-2.5 py-2 text-left transition-colors',
        wide
          ? 'flex-row items-center gap-4'
          : 'flex-col justify-between gap-1',
        active
          ? 'border-accent/35 bg-accent/15'
          : 'border-transparent bg-tile/35 hover:bg-tile/65',
        className,
      )}
    >
      <span
        className={cn(
          'flex min-w-0 items-center justify-between gap-1.5',
          wide && 'flex-1',
        )}
      >
        <span className="flex min-w-0 items-baseline gap-1">
          <span className="truncate text-[11px] font-medium text-fg">{city.name}</span>
          <span className="truncate text-[8px] text-fg-subtle">{city.country}</span>
        </span>
        <span
          className={cn(
            'shrink-0 rounded-full px-1 py-px text-[8px] tabular-nums',
            active ? 'bg-accent/15 text-accent' : 'text-fg-subtle',
          )}
        >
          {offset}
        </span>
      </span>
      <span
        className={cn(
          'flex min-w-0 items-baseline gap-1',
          wide ? 'shrink-0' : 'justify-between',
        )}
      >
        {time.period ? (
          <span className="shrink-0 text-[8px] text-fg-subtle">{time.period}</span>
        ) : null}
        <span
          className={cn(
            'truncate font-mono leading-none tabular-nums text-fg',
            wide ? 'text-[22px]' : 'text-[19px]',
          )}
        >
          {time.time}
        </span>
      </span>
      <span className={cn('truncate text-[9px] text-fg-subtle', wide && 'shrink-0')}>
        {day}
      </span>
    </button>
  )
}

export function WorldClockBody() {
  const { settings } = useApp()
  const { width, height } = useCardViewport()
  const now = useClock(settings.clock.showSeconds)
  const { data, update } = useToolCardData(WORLD_CLOCK_DEFAULTS)
  const view: WorldClockView = data.view === 'list' ? 'list' : 'focus'
  const selectedId = WORLD_CLOCK_CITIES.some((city) => city.id === data.selectedId)
    ? data.selectedId
    : WORLD_CLOCK_DEFAULTS.selectedId

  const tiny = height > 0 && height < 150
  const narrow = width > 0 && width < 220
  const small = tiny || narrow
  const compact = !tiny && height > 0 && height < 200
  const roomy = width >= 680 && height >= 300
  const listColumns = roomy ? (width >= 1000 ? 4 : 2) : 1
  const option = {
    hour12: settings.clock.hour12,
    showSeconds: settings.clock.showSeconds,
  }

  const selectedIndex = Math.max(
    0,
    WORLD_CLOCK_CITIES.findIndex((city) => city.id === selectedId),
  )
  const selected = WORLD_CLOCK_CITIES[selectedIndex]
  const selectedParts = getZonedTimeParts(now, selected.timeZone)
  const selectedTime = selectedParts
    ? formatTimeParts(selectedParts, option)
    : { time: '--:--', period: '' }
  const selectedOffset = formatOffsetFromLocal(now, selected.timeZone)
  const selectedDay = formatDayOffset(getCalendarDayOffset(now, selected.timeZone))
  const selectedDate = selectedParts
    ? `${selectedParts.month} 月 ${selectedParts.day} 日`
    : '时间不可用'
  const otherCities = WORLD_CLOCK_CITIES.filter((city) => city.id !== selected.id)

  function moveCity(step: number) {
    const next =
      (selectedIndex + step + WORLD_CLOCK_CITIES.length) % WORLD_CLOCK_CITIES.length
    update({ selectedId: WORLD_CLOCK_CITIES[next].id })
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className={cn('flex shrink-0 items-center gap-2', roomy && 'justify-between')}>
        <SegmentedControl
          value={view}
          options={VIEW_OPTIONS}
          onChange={(nextView) => update({ view: nextView })}
          size="compact"
          className={cn(roomy && 'w-[190px] shrink-0')}
        />
        {roomy ? (
          <span className="shrink-0 text-[10px] tracking-wide text-fg-subtle">
            {WORLD_CLOCK_CITIES.length} 个城市 · 实时
          </span>
        ) : null}
      </div>

      {view === 'focus' && roomy ? (
        <div
          className="grid min-h-0 flex-1 gap-2"
          style={{
            gridTemplateColumns: 'minmax(240px, 0.9fr) minmax(0, 1.35fr)',
          }}
        >
          <div className="flex min-h-0 min-w-0 flex-col justify-between rounded-2xl border border-[var(--line)] bg-tile/30 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <span className="truncate text-sm font-semibold text-fg">
                    {selected.name}
                  </span>
                  <span className="truncate text-[10px] tracking-wide text-fg-subtle">
                    {selected.country}
                  </span>
                </div>
                <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[10px] text-fg-subtle">
                  <span className="truncate">{selectedDate}</span>
                  <span className="shrink-0 opacity-60">·</span>
                  <span className="shrink-0">{selectedDay}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <span className="rounded-full bg-accent/15 px-1.5 py-px text-[9px] font-medium tabular-nums text-accent">
                  {selectedOffset}
                </span>
                <button
                  type="button"
                  onClick={() => moveCity(-1)}
                  aria-label="上一个城市"
                  className="flex size-6 items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveCity(1)}
                  aria-label="下一个城市"
                  className="flex size-6 items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex min-w-0 items-baseline gap-2">
              {selectedTime.period ? (
                <span className="shrink-0 text-[11px] font-medium text-fg-subtle">
                  {selectedTime.period}
                </span>
              ) : null}
              <time
                className="truncate text-[clamp(48px,5vw,66px)] font-[350] leading-none tracking-[-0.04em] tabular-nums text-fg"
                dateTime={now.toISOString()}
              >
                {selectedTime.time}
              </time>
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] text-fg-subtle">
              <span>{WORLD_CLOCK_CITIES.length} 个城市 · 实时更新</span>
              <button
                type="button"
                onClick={() => update({ view: 'list' })}
                className="shrink-0 rounded-md px-1 py-0.5 transition hover:bg-tile hover:text-fg"
              >
                全部城市
              </button>
            </div>
          </div>

          <div className="grid min-h-0 auto-rows-fr grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
            {otherCities.map((city) => (
              <CityClockCard
                key={city.id}
                city={city}
                now={now}
                option={option}
                onClick={() => update({ selectedId: city.id })}
                wide={
                  otherCities.length % 2 === 1 &&
                  city.id === otherCities[otherCities.length - 1].id
                }
                className={
                  otherCities.length % 2 === 1 &&
                  city.id === otherCities[otherCities.length - 1].id
                    ? 'col-span-2'
                    : undefined
                }
              />
            ))}
          </div>
        </div>
      ) : view === 'focus' ? (
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          <div className="flex min-w-0 items-center justify-between gap-1">
            <div className="flex min-w-0 items-baseline gap-1.5">
              <span
                className={cn(
                  'truncate font-medium text-fg',
                  small ? 'text-[11px]' : 'text-[13px]',
                )}
              >
                {selected.name}
              </span>
              {!small ? (
                <span className="truncate text-[9px] tracking-wide text-fg-subtle">
                  {selected.country}
                </span>
              ) : null}
              <span
                className={cn(
                  'shrink-0 rounded-full bg-accent/15 px-1.5 py-px text-[9px] font-medium tabular-nums text-accent',
                  small && narrow && 'hidden',
                  tiny && 'hidden',
                )}
              >
                {selectedOffset}
              </span>
            </div>
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => moveCity(-1)}
                aria-label="上一个城市"
                className="flex size-5 items-center justify-center rounded-md text-fg-subtle transition hover:bg-tile hover:text-fg"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => moveCity(1)}
                aria-label="下一个城市"
                className="flex size-5 items-center justify-center rounded-md text-fg-subtle transition hover:bg-tile hover:text-fg"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="flex min-w-0 items-baseline gap-1.5">
            {selectedTime.period && !small ? (
              <span className="shrink-0 text-[10px] font-medium text-fg-subtle">
                {selectedTime.period}
              </span>
            ) : null}
            <time
              className={cn(
                'truncate font-[350] leading-none tracking-[-0.03em] tabular-nums text-fg',
                small ? 'text-[26px]' : compact ? 'text-[38px]' : 'text-[48px]',
              )}
              dateTime={now.toISOString()}
            >
              {selectedTime.time}
            </time>
          </div>

          {!small ? (
            <div className="flex min-w-0 items-center gap-1.5 text-[10px] text-fg-subtle">
              <span className="truncate">{selectedDate}</span>
              <span className="shrink-0 opacity-60">·</span>
              <span className="shrink-0">{selectedDay}</span>
              <button
                type="button"
                onClick={() => update({ view: 'list' })}
                className="ml-auto shrink-0 rounded-md px-1 py-0.5 transition hover:bg-tile hover:text-fg"
              >
                全部城市
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            'no-scrollbar -mx-0.5 min-h-0 flex-1 overflow-y-auto px-0.5',
            listColumns === 1
              ? 'flex flex-col gap-1'
              : roomy
                ? 'grid auto-rows-fr gap-1.5'
                : 'grid content-start gap-1.5',
          )}
          style={
            listColumns === 1
              ? undefined
              : { gridTemplateColumns: `repeat(${listColumns}, minmax(0, 1fr))` }
          }
        >
          {listColumns > 1
            ? WORLD_CLOCK_CITIES.map((city) => (
                <CityClockCard
                  key={city.id}
                  city={city}
                  now={now}
                  option={option}
                  active={city.id === selected.id}
                  onClick={() => update({ selectedId: city.id, view: 'focus' })}
                />
              ))
            : WORLD_CLOCK_CITIES.map((city, index) => {
                const parts = getZonedTimeParts(now, city.timeZone)
                const time = parts
                  ? formatTimeParts(parts, option)
                  : { time: '--:--', period: '' }
                const day = formatDayOffset(getCalendarDayOffset(now, city.timeZone))
                const active = city.id === selected.id
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => update({ selectedId: city.id, view: 'focus' })}
                    style={{ animationDelay: `${index * 35}ms` }}
                    className={cn(
                      'animate-stagger-item flex shrink-0 items-center justify-between gap-2 rounded-lg px-2 text-left transition-colors',
                      small ? 'py-1' : 'py-1.5',
                      active
                        ? 'bg-accent/15 text-fg'
                        : 'bg-tile/35 text-fg-muted hover:bg-tile/70',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={cn(
                          'size-1.5 shrink-0 rounded-full',
                          active ? 'bg-accent' : 'bg-fg-subtle/40',
                        )}
                      />
                      <span className={cn('truncate', small ? 'text-[10px]' : 'text-[11px]')}>
                        {city.name}
                      </span>
                      {!small ? (
                        <span className="shrink-0 text-[9px] text-fg-subtle">{day}</span>
                      ) : null}
                    </span>
                    <span className="flex shrink-0 items-baseline gap-1.5">
                      {time.period && !small ? (
                        <span className="text-[8px] text-fg-subtle">{time.period}</span>
                      ) : null}
                      <span
                        className={cn(
                          'font-mono tabular-nums',
                          small ? 'text-[11px]' : 'text-[12px]',
                          active ? 'text-fg' : 'text-fg-muted',
                        )}
                      >
                        {time.time}
                      </span>
                      {!small ? (
                        <span className="w-8 text-right text-[9px] tabular-nums text-fg-subtle">
                          {formatOffsetFromLocal(now, city.timeZone)}
                        </span>
                      ) : null}
                    </span>
                  </button>
                )
              })}
        </div>
      )}
    </div>
  )
}
