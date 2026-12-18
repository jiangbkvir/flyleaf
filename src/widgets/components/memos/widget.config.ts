import { lazy } from 'react'
import { StickyNote } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'memos',
  title: '备忘录',
  description: '支持 Markdown 的快速备忘录',
  icon: StickyNote,
  category: '效率',
  order: 240,
  autoAdd: true,
  size: { w: 6, h: 6 },
  maxRows: 9,
  fillHeight: true,
  Body,
})
