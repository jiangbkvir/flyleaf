import { lazy } from 'react'
import { Clock4 } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'
import {
  CLOCK_DISPLAY_DEFAULTS,
  clockDisplayDataSchema,
} from '@/lib/model/widgets/clock-display'
import ClockDisplaySettings from './settings'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'clock-display',
  icon: Clock4,
  category: 'life',
  order: 215,
  autoAdd: false,
  size: { w: 4, h: 4 },
  maxRows: 10,
  fillHeight: true,
  fullscreenPresentation: 'immersive',
  version: 1,
  createData: () => ({ ...CLOCK_DISPLAY_DEFAULTS }),
  dataSchema: clockDisplayDataSchema,
  Body,
  Settings: ClockDisplaySettings,
})
