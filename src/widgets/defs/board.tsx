import { MemosTab } from '@/widgets/kit/board/MemosTab'
import { TodosTab } from '@/widgets/kit/board/TodosTab'
import { ListTodo, StickyNote } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'

export function MemosToolBody() {
  return (
    <div className="h-full min-h-0">
      <MemosTab />
    </div>
  )
}

export function TodosToolBody() {
  return (
    <div className="h-full min-h-0">
      <TodosTab />
    </div>
  )
}

export const widgets = [
  defineWidget({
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
    Body: MemosToolBody,
  }),
  defineWidget({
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
    Body: TodosToolBody,
  }),
]
