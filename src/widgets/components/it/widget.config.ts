import { lazy } from 'react'
import { Newspaper } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'it',
  icon: Newspaper,
  category: 'news',
  order: 100,
  autoAdd: true,
  size: { w: 6, h: 4 },
  maxRows: 6,
  Body,
})
