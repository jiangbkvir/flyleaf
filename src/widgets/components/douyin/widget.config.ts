import { lazy } from 'react'
import { Flame } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'douyin',
  icon: Flame,
  category: 'news',
  order: 40,
  autoAdd: false,
  size: { w: 4, h: 3 },
  maxRows: 6,
  Body,
})
