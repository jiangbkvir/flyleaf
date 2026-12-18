import { lazy } from 'react'
import { Drumstick } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'kfc',
  title: '疯狂星期四文案',
  description: '随机获取一条 KFC 疯狂星期四文案，可复制或换一条',
  icon: Drumstick,
  category: '其他',
  order: 125,
  autoAdd: true,
  size: { w: 6, h: 4 },
  maxRows: 6,
  fillHeight: true,
  Body,
})
