import { lazy } from 'react'
import { Smartphone } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'phone-lookup',
  icon: Smartphone,
  category: 'tools',
  order: 237,
  autoAdd: false,
  size: { w: 4, h: 4 },
  maxRows: 5,
  Body,
})
