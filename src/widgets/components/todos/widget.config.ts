import { lazy } from 'react'
import { ListTodo } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'todos',
  icon: ListTodo,
  category: 'productivity',
  order: 250,
  autoAdd: true,
  size: { w: 6, h: 6 },
  maxRows: 9,
  fillHeight: true,
  Body,
})
