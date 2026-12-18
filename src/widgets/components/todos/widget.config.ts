import { lazy } from 'react'
import { ListTodo } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

const Body = lazy(() => import('./body'))

export default defineWidget({
  id: 'todos',
  title: '待办事项',
  description: '简单直接的每日待办清单',
  icon: ListTodo,
  category: '效率',
  order: 250,
  autoAdd: true,
  size: { w: 6, h: 6 },
  maxRows: 9,
  fillHeight: true,
  Body,
})
