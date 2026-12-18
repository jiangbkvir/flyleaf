import { lazy } from 'react'
import { KeyRound } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'password',
  title: '随机密码',
  description: '按长度与字符集生成随机密码',
  icon: KeyRound,
  category: '工具',
  order: 160,
  autoAdd: true,
  size: { w: 4, h: 3 },
  maxRows: 4,
  Body,
})
