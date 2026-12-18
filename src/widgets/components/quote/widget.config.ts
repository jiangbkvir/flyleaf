import { lazy } from 'react'
import { Quote } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'quote',
  title: '每日一言',
  description: '每次打开页面获取一句新的一言',
  icon: Quote,
  category: '其他',
  order: 120,
  autoAdd: true,
  size: { w: 4, h: 2 },
  maxRows: 3,
  fillHeight: true,
  Body,
})
