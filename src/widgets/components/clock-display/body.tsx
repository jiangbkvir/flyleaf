import {
  CLOCK_DISPLAY_DEFAULTS,
  normalizeClockDisplayData,
} from '@/lib/model/widgets/clock-display'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { useWidgetFullscreen } from '@/widgets/kit/fullscreen'
import { useCardViewport } from '@/widgets/kit/viewport'
import { ClockDisplayCardActions } from './controls'
import { ClockDisplayStage } from './stage'

export default function ClockDisplayBody() {
  const { data } = useWidgetCard(CLOCK_DISPLAY_DEFAULTS)
  const { width, height } = useCardViewport()
  const { isFullscreen } = useWidgetFullscreen()

  return (
    <ClockDisplayStage
      data={normalizeClockDisplayData(data)}
      isFullscreen={isFullscreen}
      width={width}
      height={height}
    >
      <ClockDisplayCardActions />
    </ClockDisplayStage>
  )
}
