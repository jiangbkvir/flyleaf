import { lazy } from 'react'
import { Newspaper } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'ai',
  title: 'AI 资讯',
  description: '60s API 实时资讯',
  icon: Newspaper,
  category: '资讯',
  order: 110,
  autoAdd: true,
  size: { w: 6, h: 4 },
  maxRows: 6,
  Body,
})
