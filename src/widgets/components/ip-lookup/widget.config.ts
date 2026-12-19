import { lazy } from 'react'
import { Globe2 } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'ip-lookup',
  icon: Globe2,
  category: 'tools',
  order: 236,
  autoAdd: false,
  size: { w: 4, h: 5 },
  maxRows: 6,
  Body,
})
