import { lazy } from 'react'
import { ScanLine } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'qr-decoder',
  title: '二维码解析',
  description: '从图片中识别并解析二维码内容',
  icon: ScanLine,
  category: '工具',
  order: 230,
  autoAdd: true,
  size: { w: 4, h: 5 },
  maxRows: 6,
  Body,
})
