import { formatClockDisplayTimeLabel } from '@/lib/model/widgets/clock-display'
import type { ClockThemeProps } from '../types'
import { ClockDateLabel, ClockPeriod, ClockSeconds } from '../parts'

export function DefaultClockTheme({
  now,
  time,
  showDate,
  showSeconds,
  compact,
}: ClockThemeProps) {
  return (
    <div className="clock-theme-inner clock-default">
      <div className="clock-default-time-row">
        <ClockPeriod period={time.period} />
        <time
          className="clock-default-time clock-digits"
          dateTime={now.toISOString()}
          aria-label={formatClockDisplayTimeLabel(time, showSeconds)}
        >
          {time.hourText}
          <span className="clock-colon">:</span>
          {time.minuteText}
          {showSeconds ? <ClockSeconds value={time.secondText} /> : null}
        </time>
      </div>
      {showDate ? <ClockDateLabel now={now} compact={compact} /> : null}
    </div>
  )
}
