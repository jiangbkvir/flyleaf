import { TodosTab } from '@/widgets/kit/board/TodosTab'

export default function TodosBody() {
  return (
    <div className="h-full min-h-0">
      <TodosTab widgetId="todos" />
    </div>
  )
}
