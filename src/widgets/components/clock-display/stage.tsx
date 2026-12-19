import type { ReactNode } from 'react'
import '@/styles/clock-display.css'
import { useWidgetI18n } from '@/lib/i18n'
import { useClock } from '@/lib/ui/use-clock'
import {
  formatClockDisplayTime,
  isClockDisplayTheme,
  type ClockDisplayData,
  type ClockDisplayTheme,
} from '@/lib/model/widgets/clock-display'
import { AnalogClockTheme } from './themes/analog'
import { ComicClockTheme } from './themes/comic'
import { DefaultClockTheme } from './themes/default'
import { DigitalWatchClockTheme } from './themes/digital-watch'
import { FlipClockTheme } from './themes/flip'
import { LedClockTheme } from './themes/led'
import { StandbyClockTheme } from './themes/standby'
import type { ClockStageStyle, ClockThemeComponent } from './types'
import type clockDisplayMessages from './i18n/zh-CN'

const THEME_COMPONENTS: Record<ClockDisplayTheme, ClockThemeComponent> = {
  default: DefaultClockTheme,
  'digital-watch': DigitalWatchClockTheme,
  comic: ComicClockTheme,
  led: LedClockTheme,
  flip: FlipClockTheme,
  analog: AnalogClockTheme,
  standby: StandbyClockTheme,
}

export function ClockDisplayStage({
  data,
  isFullscreen = false,
  width = 0,
  height = 0,
  children,
}: {
  data: ClockDisplayData
  isFullscreen?: boolean
  width?: number
  height?: number
  children?: ReactNode
}) {
  const { locale, t } = useWidgetI18n<typeof clockDisplayMessages>('clock-display')
  const now = useClock(true)
  const theme = isClockDisplayTheme(data.theme) ? data.theme : 'default'
  const Theme = THEME_COMPONENTS[theme]
  const compact =
    !isFullscreen && ((width > 0 && width < 340) || (height > 0 && height < 230))
  const tone = data.fullscreenTone === 'light' ? 'light' : 'dark'
  const time = formatClockDisplayTime(now, data.hour12 === true, locale, t)
  const style: ClockStageStyle = {
    '--clock-width': width > 0 ? `${width}px` : '100%',
    '--clock-height': height > 0 ? `${height}px` : '100%',
  }

  return (
    <div
      className="clock-display-stage"
      data-theme={theme}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      data-tone={tone}
      data-show-seconds={data.showSeconds === true ? 'true' : undefined}
      style={style}
    >
      <div key={theme} className="clock-display-scene">
        <Theme
          now={now}
          time={time}
          showDate={data.showDate !== false}
          showSeconds={data.showSeconds === true}
          compact={compact}
        />
      </div>
      {isFullscreen ? null : children}
    </div>
  )
}
