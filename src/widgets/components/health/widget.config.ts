import { lazy } from 'react'
import { HeartPulse } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'health',
  icon: HeartPulse,
  category: 'life',
  order: 190,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 4,
  Body,
})
