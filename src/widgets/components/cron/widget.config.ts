import { lazy } from 'react'
import { CalendarClock } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'cron',
  title: 'Cron 表达式',
  description: '解析 Cron 表达式并预览接下来几次执行时间',
  icon: CalendarClock,
  category: '工具',
  order: 200,
  autoAdd: true,
  size: { w: 6, h: 4 },
  maxRows: 5,
  Body,
})
