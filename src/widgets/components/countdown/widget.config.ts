import { lazy } from 'react'
import { CalendarDays } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'countdown',
  icon: CalendarDays,
  category: 'productivity',
  order: 170,
  autoAdd: true,
  size: { w: 6, h: 5 },
  maxRows: 6,
  fillHeight: true,
  Body,
})
