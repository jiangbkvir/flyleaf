import type { ComponentType, CSSProperties } from 'react'
import type { ClockDisplayTime } from '@/lib/model/widgets/clock-display'

export interface ClockThemeProps {
  now: Date
  time: ClockDisplayTime
  showDate: boolean
  showSeconds: boolean
  compact: boolean
}

export type ClockThemeComponent = ComponentType<ClockThemeProps>

export type ClockStageStyle = CSSProperties & {
  '--clock-width': string
  '--clock-height': string
}
