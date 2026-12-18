import { lazy } from 'react'
import { HeartPulse } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'health',
  title: 'BMI · 体脂 · BMR',
  description: '根据身高体重估算 BMI、体脂率与基础代谢',
  icon: HeartPulse,
  category: '生活',
  order: 190,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 4,
  Body,
})
