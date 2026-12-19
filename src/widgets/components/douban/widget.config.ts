import { lazy } from 'react'
import { Film } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'douban',
  icon: Film,
  category: 'news',
  order: 140,
  autoAdd: true,
  size: { w: 6, h: 5 },
  maxRows: 10,
  fillHeight: true,
  Body,
})
