import { lazy } from 'react'
import { Ruler } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'converter',
  icon: Ruler,
  category: 'tools',
  order: 180,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 4,
  Body,
})
