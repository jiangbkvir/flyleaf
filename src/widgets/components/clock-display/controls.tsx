import { Check, ChevronDown } from 'lucide-react'
import {
  CLOCK_DISPLAY_DEFAULTS,
  CLOCK_DISPLAY_THEMES,
  isClockDisplayTheme,
} from '@/lib/model/widgets/clock-display'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { useWidgetFullscreen } from '@/widgets/kit/fullscreen'
import { useCardViewport } from '@/widgets/kit/viewport'

export function ClockDisplayCardActions() {
  const { data, update } = useWidgetCard(CLOCK_DISPLAY_DEFAULTS)
  const { enterFullscreen } = useWidgetFullscreen()
  const { width } = useCardViewport()
  const theme = isClockDisplayTheme(data.theme) ? data.theme : 'default'
  const tone = data.fullscreenTone === 'light' ? 'light' : 'dark'
  const showDate = data.showDate !== false
  const showSeconds = data.showSeconds === true
  const hour12 = data.hour12 === true
  const compact = width > 0 && width < 300
  const tiny = width > 0 && width < 150

  return (
    <div
      className="clock-card-actions"
      role="toolbar"
      aria-label="时间展示快捷操作"
    >
      <button
        type="button"
        className="clock-card-action"
        aria-label="全屏显示时间"
        title="全屏显示"
        onClick={enterFullscreen}
      >
        <span className="clock-card-action-label">{tiny ? '全' : '全屏'}</span>
      </button>
      <button
        type="button"
        className="clock-card-action"
        aria-label={`全屏明暗：当前${tone === 'dark' ? '深色' : '浅色'}模式`}
        title="切换全屏明暗"
        onClick={() => update({ fullscreenTone: tone === 'dark' ? 'light' : 'dark' })}
      >
        <span className="clock-card-action-label">
          {tiny
            ? tone === 'dark'
              ? '深'
              : '浅'
            : compact
            ? tone === 'dark'
              ? '深色'
              : '浅色'
            : tone === 'dark'
              ? '深色模式'
              : '浅色模式'}
        </span>
      </button>
      <button
        type="button"
        className="clock-card-action"
        data-active={showDate ? 'true' : undefined}
        aria-label="显示日期"
        aria-pressed={showDate}
        title={showDate ? '隐藏日期' : '显示日期'}
        onClick={() => update({ showDate: !showDate })}
      >
        <span className="clock-card-action-label">{tiny ? '日' : '日期'}</span>
      </button>
      <button
        type="button"
        className="clock-card-action"
        data-active={hour12 ? 'true' : undefined}
        aria-label="使用 12 小时制"
        aria-pressed={hour12}
        title={hour12 ? '切换为 24 小时制' : '切换为 12 小时制'}
        onClick={() => update({ hour12: !hour12 })}
      >
        <span className="clock-card-action-label">
          {compact ? '12/24' : '12H/24H'}
        </span>
      </button>
      <button
        type="button"
        className="clock-card-action"
        data-active={showSeconds ? 'true' : undefined}
        aria-label="显示秒"
        aria-pressed={showSeconds}
        title={showSeconds ? '隐藏秒' : '显示秒'}
        onClick={() => update({ showSeconds: !showSeconds })}
      >
        <span className="clock-card-action-label">秒</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="clock-card-action"
            aria-label="选择时钟主题"
            title="选择时钟主题"
          >
            <span className="clock-card-action-label">
              {tiny ? '主' : '主题'}
            </span>
            <ChevronDown className="clock-card-action-chevron" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="min-w-40">
          {CLOCK_DISPLAY_THEMES.map((item) => (
            <DropdownMenuItem
              key={item.id}
              onSelect={() => update({ theme: item.id })}
              className={item.id === theme ? 'text-accent' : undefined}
            >
              <Check
                className={item.id === theme ? 'size-3.5' : 'size-3.5 opacity-0'}
                aria-hidden="true"
              />
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
