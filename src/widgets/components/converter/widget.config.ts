import { lazy } from 'react'
import { Ruler } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'converter',
  title: '单位换算',
  description: '长度、重量、温度、面积与数据大小换算',
  icon: Ruler,
  category: '工具',
  order: 180,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 4,
  Body,
})
