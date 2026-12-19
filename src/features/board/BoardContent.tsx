import { StickyNote, ListTodo } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { BoardTab } from '@/types'
import { MemosTab } from '@/widgets/kit/board/MemosTab'
import { TodosTab } from '@/widgets/kit/board/TodosTab'
import { useI18n } from '@/lib/i18n'

const TABS: { id: BoardTab; icon: typeof StickyNote }[] = [
  { id: 'memos', icon: StickyNote },
  { id: 'todos', icon: ListTodo },
]

export function BoardTabs({
  tab,
  onChange,
}: {
  tab: BoardTab
  onChange: (tab: BoardTab) => void
}) {
  const { t } = useI18n()
  return (
    <div className="flex shrink-0 items-center gap-0.5 rounded-full bg-tile/70 p-0.5">
      {TABS.map(({ id, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={tab === id}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-[background-color,color,transform] duration-200 active:scale-95',
            tab === id
              ? 'bg-accent text-accent-fg shadow-sm'
              : 'text-fg-subtle hover:text-fg',
          )}
        >
          <Icon className="size-3.5" strokeWidth={1.9} />
          {t(`boardPanel.tabs.${id}`)}
        </button>
      ))}
    </div>
  )
}

export function BoardBody({ tab }: { tab: BoardTab }) {
  return (
    <div key={tab} className="animate-tab-panel-in h-full min-h-0">
      {tab === 'memos' ? <MemosTab /> : <TodosTab />}
    </div>
  )
}
