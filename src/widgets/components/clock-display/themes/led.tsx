import { formatClockDisplayTimeLabel } from '@/lib/model/widgets/clock-display'
import type { ClockThemeProps } from '../types'
import { ClockDateLabel, ClockPeriod, ClockSeconds } from '../parts'

export function LedClockTheme({
  now,
  time,
  showDate,
  showSeconds,
  compact,
}: ClockThemeProps) {
  return (
    <div className="clock-theme-inner clock-led-wrap">
      <div className="clock-led-panel">
        <div className="clock-led-label">
          <span>LED CLOCK</span>
          <ClockPeriod period={time.period} />
        </div>
        <time
          className="clock-led-time clock-digits"
          dateTime={now.toISOString()}
          aria-label={formatClockDisplayTimeLabel(time, showSeconds)}
        >
          {time.hourText}
          <span className="clock-colon">:</span>
          {time.minuteText}
          {showSeconds ? (
            <ClockSeconds
              value={time.secondText}
              className="clock-led-seconds"
            />
          ) : null}
        </time>
        {showDate ? (
          <ClockDateLabel now={now} compact={compact} className="clock-led-date" />
        ) : null}
      </div>
    </div>
  )
}
