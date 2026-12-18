import { lazy } from 'react'
import { Flame } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'douyin',
  title: '抖音热搜',
  description: '60s API 实时资讯',
  icon: Flame,
  category: '资讯',
  order: 40,
  autoAdd: false,
  size: { w: 4, h: 3 },
  maxRows: 6,
  Body,
})
