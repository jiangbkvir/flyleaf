import { lazy } from 'react'
import { Gamepad2 } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'epic-games',
  icon: Gamepad2,
  category: 'news',
  order: 150,
  autoAdd: true,
  size: { w: 6, h: 3 },
  maxRows: 5,
  fillHeight: true,
  Body,
})
