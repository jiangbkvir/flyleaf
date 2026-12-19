import { lazy } from 'react'
import { Drumstick } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'kfc',
  icon: Drumstick,
  category: 'other',
  order: 125,
  autoAdd: true,
  size: { w: 6, h: 4 },
  maxRows: 6,
  fillHeight: true,
  Body,
})
