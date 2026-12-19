import { lazy } from 'react'
import { StickyNote } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'memos',
  icon: StickyNote,
  category: 'productivity',
  order: 240,
  autoAdd: true,
  size: { w: 6, h: 6 },
  maxRows: 9,
  fillHeight: true,
  Body,
})
