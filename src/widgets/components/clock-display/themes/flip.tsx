import { useEffect, useRef, useState } from 'react'
import {
  formatClockDisplayTimeLabel,
  splitClockDigits,
} from '@/lib/model/widgets/clock-display'
import type { ClockThemeProps } from '../types'
import { ClockDateLabel, ClockPeriod } from '../parts'

function FlipDigit({ value }: { value: string }) {
  const currentRef = useRef(value)
  const [display, setDisplay] = useState<{
    current: string
    previous: string | null
  }>({ current: value, previous: null })

  useEffect(() => {
    if (value === currentRef.current) return
    const previous = currentRef.current
    currentRef.current = value
    setDisplay({ current: value, previous })
    const timer = window.setTimeout(
      () => setDisplay({ current: value, previous: null }),
      720,
    )
    return () => window.clearTimeout(timer)
  }, [value])

  return (
    <span className="clock-flip-digit">
      <span className="clock-flip-digit-current" aria-hidden="true">
        {display.current}
      </span>
      {display.previous ? (
        <span
          key={`${value}-${display.previous}`}
          className="clock-flip-digit-previous"
          aria-hidden="true"
        >
          {display.previous}
        </span>
      ) : null}
    </span>
  )
}

function FlipPair({ value }: { value: string }) {
  return (
    <span className="clock-flip-pair">
      {splitClockDigits(value).map((digit, index) => (
        <FlipDigit key={index} value={digit} />
      ))}
    </span>
  )
}

export function FlipClockTheme({
  now,
  time,
  showDate,
  showSeconds,
  compact,
}: ClockThemeProps) {
  return (
    <div className="clock-theme-inner clock-flip">
      <div className="clock-flip-time-row">
        <FlipPair value={time.hourText} />
        <span className="clock-flip-colon" aria-hidden="true">
          :
        </span>
        <FlipPair value={time.minuteText} />
        {showSeconds ? (
          <span className="clock-flip-seconds">
            <span className="clock-flip-seconds-colon" aria-hidden="true">
              :
            </span>
            <FlipPair value={time.secondText} />
          </span>
        ) : null}
        <ClockPeriod period={time.period} className="clock-flip-period" />
      </div>
      <time className="sr-only" dateTime={now.toISOString()}>
        {formatClockDisplayTimeLabel(time, showSeconds)}
      </time>
      {showDate ? (
        <ClockDateLabel now={now} compact={compact} className="clock-flip-date" />
      ) : null}
    </div>
  )
}
