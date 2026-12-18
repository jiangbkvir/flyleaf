import { lazy } from 'react'
import { Gamepad2 } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'epic-games',
  title: 'Epic 免费游戏',
  description: 'Epic 商城本周免费与即将免费的游戏',
  icon: Gamepad2,
  category: '资讯',
  order: 150,
  autoAdd: true,
  size: { w: 6, h: 3 },
  maxRows: 5,
  fillHeight: true,
  Body,
})
