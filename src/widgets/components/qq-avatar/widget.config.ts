import { lazy } from 'react'
import { UserRound } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'qq-avatar',
  icon: UserRound,
  category: 'tools',
  order: 235,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 4,
  Body,
})
