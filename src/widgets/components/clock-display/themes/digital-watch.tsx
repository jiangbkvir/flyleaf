import { formatClockDisplayTimeLabel } from '@/lib/model/widgets/clock-display'
import type { ClockThemeProps } from '../types'
import { ClockDateLabel, ClockPeriod, ClockSeconds } from '../parts'

export function DigitalWatchClockTheme({
  now,
  time,
  showDate,
  showSeconds,
  compact,
}: ClockThemeProps) {
  return (
    <div className="clock-theme-inner clock-watch">
      <div className="clock-watch-shell">
        <div className="clock-watch-topline">
          <span>FLYLEAF</span>
          <span>QUARTZ</span>
        </div>
        <div className="clock-watch-time-row">
          <ClockPeriod period={time.period} />
          <time
            className="clock-watch-time clock-digits"
            dateTime={now.toISOString()}
            aria-label={formatClockDisplayTimeLabel(time, showSeconds)}
          >
            {time.hourText}
            <span className="clock-colon">:</span>
            {time.minuteText}
            {showSeconds ? (
              <ClockSeconds
                value={time.secondText}
                className="clock-watch-seconds"
              />
            ) : null}
          </time>
        </div>
        {showDate ? <ClockDateLabel now={now} compact={compact} /> : null}
      </div>
    </div>
  )
}
