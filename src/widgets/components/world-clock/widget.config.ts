import { lazy } from 'react'
import { Clock3 } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'world-clock',
  title: '世界时钟',
  description: '查看不同城市的当前时间与时差',
  icon: Clock3,
  category: '生活',
  order: 210,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 10,
  fillHeight: true,
  Body,
})
