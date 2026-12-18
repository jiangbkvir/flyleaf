import { formatClockDisplayTimeLabel } from '@/lib/model/widgets/clock-display'
import type { ClockThemeProps } from '../types'
import { ClockDateLabel, ClockPeriod, ClockSeconds } from '../parts'

export function ComicClockTheme({
  now,
  time,
  showDate,
  showSeconds,
  compact,
}: ClockThemeProps) {
  return (
    <div className="clock-theme-inner clock-comic">
      <div className="clock-comic-burst" aria-hidden="true" />
      <div className="clock-comic-time-row">
        <ClockPeriod period={time.period} className="clock-comic-period" />
        <time
          className="clock-comic-time clock-digits"
          dateTime={now.toISOString()}
          aria-label={formatClockDisplayTimeLabel(time, showSeconds)}
        >
          {time.hourText}
          <span className="clock-colon">:</span>
          {time.minuteText}
          {showSeconds ? (
            <ClockSeconds
              value={time.secondText}
              className="clock-comic-seconds"
            />
          ) : null}
        </time>
      </div>
      {showDate ? (
        <ClockDateLabel now={now} compact={compact} className="clock-comic-date" />
      ) : null}
    </div>
  )
}
