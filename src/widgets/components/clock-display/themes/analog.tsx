import { formatClockDisplayTimeLabel } from '@/lib/model/widgets/clock-display'
import type { ClockThemeProps } from '../types'
import { ClockDateLabel, ClockPeriod, ClockSeconds } from '../parts'

const HOUR_MARKS = Array.from({ length: 12 }, (_, index) => index + 1)
const MINUTE_MARKS = Array.from({ length: 60 }, (_, index) => index)

export function AnalogClockTheme({
  now,
  time,
  showDate,
  showSeconds,
  compact,
}: ClockThemeProps) {
  const hours = now.getHours() % 12
  const minutes = now.getMinutes()
  const seconds = now.getSeconds()
  const hourAngle = hours * 30 + minutes * 0.5
  const minuteAngle = minutes * 6 + seconds * 0.1
  const secondAngle = seconds * 6

  return (
    <div className="clock-theme-inner clock-analog">
      <div className="clock-analog-main">
        <svg
          className="clock-analog-face"
          viewBox="0 0 200 200"
          role="img"
          aria-label={formatClockDisplayTimeLabel(time, showSeconds)}
        >
          <circle className="clock-analog-rim" cx="100" cy="100" r="94" />
          {MINUTE_MARKS.map((mark) => {
            const major = mark % 5 === 0
            return (
              <line
                key={mark}
                className={major ? 'clock-analog-tick-major' : 'clock-analog-tick'}
                x1="100"
                y1={major ? 10 : 13}
                x2="100"
                y2={major ? 20 : 17}
                transform={`rotate(${mark * 6} 100 100)`}
              />
            )
          })}
          {HOUR_MARKS.map((hour) => {
            const angle = hour * 30 * (Math.PI / 180)
            return (
              <text
                key={hour}
                className="clock-analog-number"
                x={100 + Math.sin(angle) * 70}
                y={100 - Math.cos(angle) * 70 + 4}
                textAnchor="middle"
              >
                {hour}
              </text>
            )
          })}
          <g transform={`rotate(${hourAngle} 100 100)`}>
            <line
              className="clock-analog-hour-hand"
              x1="100"
              y1="106"
              x2="100"
              y2="49"
            />
          </g>
          <g transform={`rotate(${minuteAngle} 100 100)`}>
            <line
              className="clock-analog-minute-hand"
              x1="100"
              y1="108"
              x2="100"
              y2="27"
            />
          </g>
          {showSeconds ? (
            <g transform={`rotate(${secondAngle} 100 100)`}>
              <line
                className="clock-analog-second-hand"
                x1="100"
                y1="114"
                x2="100"
                y2="34"
              />
            </g>
          ) : null}
          <circle className="clock-analog-pin" cx="100" cy="100" r="5" />
          <circle className="clock-analog-pin-inner" cx="100" cy="100" r="2" />
        </svg>
      </div>
      <div className="clock-analog-digital">
        <ClockPeriod period={time.period} />
        <span className="clock-digits">{time.text}</span>
        {showSeconds ? <ClockSeconds value={time.secondText} /> : null}
      </div>
      {showDate ? (
        <ClockDateLabel now={now} compact={compact} className="clock-analog-date" />
      ) : null}
    </div>
  )
}
