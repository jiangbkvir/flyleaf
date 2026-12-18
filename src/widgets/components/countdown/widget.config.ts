import { lazy } from 'react'
import { CalendarDays } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'countdown',
  title: '倒数日 · 节假日',
  description: '倒数日、节假日与农历日期',
  icon: CalendarDays,
  category: '效率',
  order: 170,
  autoAdd: true,
  size: { w: 6, h: 5 },
  maxRows: 6,
  fillHeight: true,
  Body,
})
