import { lazy } from 'react'
import { UserRound } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'qq-avatar',
  title: 'QQ 头像解析',
  description: '输入 QQ 号查看、复制或打开高清头像',
  icon: UserRound,
  category: '工具',
  order: 235,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 4,
  Body,
})
