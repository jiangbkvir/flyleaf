import { lazy } from 'react'
import { Newspaper } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: '60s',
  icon: Newspaper,
  category: 'news',
  order: 10,
  autoAdd: true,
  size: { w: 12, h: 4 },
  maxRows: 5,
  Body,
})
