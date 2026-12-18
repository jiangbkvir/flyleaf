import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, Star, Trash2 } from 'lucide-react'
import { EngineIcon } from '@/components/EngineIcon'
import { Switch } from '@/components/ui/switch'
import type { SearchEngine } from '@/types'
import { cn } from '@/lib/utils'

export function SortableEngineRow({
  engine,
  active,
  onToggle,
  onActivate,
  onEdit,
  onDelete,
}: {
  engine: SearchEngine
  active: boolean
  onToggle: () => void
  onActivate: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: engine.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2 rounded-xl border border-transparent px-1.5 py-1.5 transition hover:border-[var(--line)] hover:bg-tile',
        isDragging && 'z-20 border-accent/40 bg-tile opacity-80 shadow-lg',
      )}
    >
      <button
        type="button"
        className="flex size-6 shrink-0 cursor-grab items-center justify-center rounded text-fg-subtle active:cursor-grabbing"
        aria-label="拖动排序"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <EngineIcon host={engine.host} name={engine.name} color={engine.color} className="size-5" />
      <button type="button" onClick={onActivate} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[13px] font-medium text-fg">{engine.name}</span>
        <span className="block truncate text-[10px] text-fg-subtle">{engine.category}</span>
      </button>
      {active ? <Star className="size-3.5 fill-current text-accent" /> : null}
      {!engine.builtin ? (
        <button
          type="button"
          onClick={onEdit}
          className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition hover:bg-black/10 hover:text-fg"
          aria-label="编辑"
        >
          <Pencil className="size-3.5" />
        </button>
      ) : null}
      {!engine.builtin ? (
        <button
          type="button"
          onClick={onDelete}
          className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition hover:bg-red-500/10 hover:text-red-500"
          aria-label="删除"
        >
          <Trash2 className="size-3.5" />
        </button>
      ) : null}
      <Switch checked={engine.enabled} onCheckedChange={onToggle} aria-label="启用搜索引擎" />
    </div>
  )
}
