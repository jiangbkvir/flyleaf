import { lazy } from 'react'
import { CalendarClock } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'cron',
  icon: CalendarClock,
  category: 'tools',
  order: 200,
  autoAdd: true,
  size: { w: 6, h: 4 },
  maxRows: 5,
  Body,
})
