import { createContext, useContext } from 'react'
import type { WidgetFullscreenPresentation } from '@/widgets/types'

export interface WidgetFullscreenContextValue {
  isFullscreen: boolean
  presentation: WidgetFullscreenPresentation
  enterFullscreen: () => void
  exitFullscreen: () => void
}

const noop = () => {}

export const WidgetFullscreenContext = createContext<WidgetFullscreenContextValue>({
  isFullscreen: false,
  presentation: 'card',
  enterFullscreen: noop,
  exitFullscreen: noop,
})

export function useWidgetFullscreen() {
  return useContext(WidgetFullscreenContext)
}
