import { lazy } from 'react'
import { History } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'history',
  title: '历史上的今天',
  description: '60s API 实时资讯',
  icon: History,
  category: '资讯',
  order: 90,
  autoAdd: true,
  size: { w: 6, h: 4 },
  maxRows: 6,
  Body,
})
