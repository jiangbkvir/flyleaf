import { lazy } from 'react'
import { ScanLine } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'qr-decoder',
  icon: ScanLine,
  category: 'tools',
  order: 230,
  autoAdd: true,
  size: { w: 4, h: 5 },
  maxRows: 6,
  Body,
})
