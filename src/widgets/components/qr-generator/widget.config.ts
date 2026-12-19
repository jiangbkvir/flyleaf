import { lazy } from 'react'
import { QrCode } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'qr-generator',
  icon: QrCode,
  category: 'tools',
  order: 220,
  autoAdd: true,
  size: { w: 4, h: 5 },
  maxRows: 6,
  Body,
})
