import { lazy } from 'react'
import { Film } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'douban',
  title: '豆瓣电影推荐',
  icon: Film,
  category: '资讯',
  order: 140,
  autoAdd: true,
  size: { w: 6, h: 5 },
  maxRows: 10,
  fillHeight: true,
  Body,
})
