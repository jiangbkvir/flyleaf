import { MemosTab } from '@/features/board/MemosTab'
import { TodosTab } from '@/features/board/TodosTab'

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
