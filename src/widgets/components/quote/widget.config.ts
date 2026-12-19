import { lazy } from 'react'
import { Quote } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'quote',
  icon: Quote,
  category: 'other',
  order: 120,
  autoAdd: true,
  size: { w: 4, h: 2 },
  maxRows: 3,
  fillHeight: true,
  Body,
})
