import { lazy } from 'react'
import { Clock3 } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'world-clock',
  icon: Clock3,
  category: 'life',
  order: 210,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 10,
  fillHeight: true,
  Body,
})
