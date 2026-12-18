import { lazy } from 'react'
import { Newspaper } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: '60s',
  title: '每日 60 秒',
  description: '每天一分钟，了解天下事',
  icon: Newspaper,
  category: '资讯',
  order: 10,
  autoAdd: true,
  size: { w: 12, h: 4 },
  maxRows: 5,
  Body,
})
