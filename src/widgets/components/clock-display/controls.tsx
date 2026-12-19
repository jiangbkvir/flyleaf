import { Check, ChevronDown } from 'lucide-react'
import { useWidgetI18n } from '@/lib/i18n'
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
import type clockDisplayMessages from './i18n/zh-CN'

export function ClockDisplayCardActions() {
  const { data, update } = useWidgetCard(CLOCK_DISPLAY_DEFAULTS)
  const { t } = useWidgetI18n<typeof clockDisplayMessages>('clock-display')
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
      aria-label={t('actions.toolbar')}
    >
      <button
        type="button"
        className="clock-card-action"
        aria-label={t('actions.fullscreen')}
        title={t('actions.fullscreenTitle')}
        onClick={enterFullscreen}
      >
          <span className="clock-card-action-label">
            {tiny ? t('actions.fullscreenShort') : t('actions.fullscreenLabel')}
          </span>
      </button>
      <button
        type="button"
        className="clock-card-action"
        aria-label={t('actions.toneCurrent', {
          tone: tone === 'dark' ? t('actions.toneDark') : t('actions.toneLight'),
        })}
        title={t('actions.toneToggle')}
        onClick={() => update({ fullscreenTone: tone === 'dark' ? 'light' : 'dark' })}
      >
        <span className="clock-card-action-label">
          {tiny
            ? tone === 'dark'
              ? t('actions.toneDarkShort')
              : t('actions.toneLightShort')
            : compact
            ? tone === 'dark'
              ? t('actions.toneDarkCompact')
              : t('actions.toneLightCompact')
            : tone === 'dark'
              ? t('actions.toneDark')
              : t('actions.toneLight')}
        </span>
      </button>
      <button
        type="button"
        className="clock-card-action"
        data-active={showDate ? 'true' : undefined}
        aria-label={t('actions.dateAria')}
        aria-pressed={showDate}
        title={showDate ? t('actions.hideDate') : t('actions.showDate')}
        onClick={() => update({ showDate: !showDate })}
      >
        <span className="clock-card-action-label">
          {tiny ? t('actions.dateShort') : t('actions.date')}
        </span>
      </button>
      <button
        type="button"
        className="clock-card-action"
        data-active={hour12 ? 'true' : undefined}
        aria-label={t('actions.hour12Aria')}
        aria-pressed={hour12}
        title={hour12 ? t('actions.hour12To24') : t('actions.hour12To12')}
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
        aria-label={t('actions.secondsAria')}
        aria-pressed={showSeconds}
        title={showSeconds ? t('actions.hideSeconds') : t('actions.showSeconds')}
        onClick={() => update({ showSeconds: !showSeconds })}
      >
        <span className="clock-card-action-label">{t('actions.secondsShort')}</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="clock-card-action"
            aria-label={t('actions.selectTheme')}
            title={t('actions.selectTheme')}
          >
            <span className="clock-card-action-label">
              {tiny ? t('actions.themeShort') : t('actions.theme')}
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
              {t(`themes.${item.id}`)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
