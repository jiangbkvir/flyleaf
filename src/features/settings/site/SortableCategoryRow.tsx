import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { EyeOff, GripVertical } from 'lucide-react'
import type { BookmarkCategory } from '@/types'
import { cn } from '@/lib/utils'

export function SortableCategoryRow({
  category,
  selected,
  linkCount,
  onSelect,
}: {
  category: BookmarkCategory
  selected: boolean
  linkCount: number
  onSelect: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex shrink-0 items-center gap-0.5 rounded-xl transition md:w-full',
        selected
          ? 'bg-accent/15 text-accent'
          : 'text-fg-muted hover:bg-tile hover:text-fg',
        isDragging && 'z-20 bg-tile opacity-80 shadow-lg',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="flex size-7 shrink-0 cursor-grab items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg active:cursor-grabbing"
        aria-label={`拖动排序：${category.name}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl px-2 py-2 text-left text-[12px] font-medium"
      >
        <span className="truncate">{category.name}</span>
        <span className="ml-auto text-[10px] text-fg-subtle">{linkCount}</span>
        {!category.visible ? <EyeOff className="size-3 text-fg-subtle" /> : null}
      </button>
    </div>
  )
}
