import { lazy } from 'react'
import { KeyRound } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'password',
  icon: KeyRound,
  category: 'tools',
  order: 160,
  autoAdd: true,
  size: { w: 4, h: 3 },
  maxRows: 4,
  Body,
})
