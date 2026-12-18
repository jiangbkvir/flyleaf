import { lazy } from 'react'
import { CloudSun } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'weather',
  title: '天气',
  icon: CloudSun,
  category: '生活',
  order: 130,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 5,
  fillHeight: true,
  createData: () => ({ city: '北京' }),
  Body,
})
