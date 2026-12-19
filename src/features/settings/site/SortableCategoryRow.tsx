import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { EyeOff, GripVertical } from 'lucide-react'
import type { BookmarkCategory } from '@/types'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import { siteCategoryLabel } from '@/lib/model/bookmarks/site-display'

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
  const { t } = useI18n()
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id })
  const name = siteCategoryLabel(t, category)

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex min-h-11 w-full items-center transition-colors',
        selected
          ? 'bg-accent/12 text-accent'
          : 'text-fg-muted hover:bg-tile/50 hover:text-fg',
        isDragging && 'z-20 bg-tile opacity-95 shadow-lg ring-1 ring-inset ring-accent/40',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="flex size-11 shrink-0 cursor-grab items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg active:cursor-grabbing sm:size-8"
        aria-label={t('settingsSite.dragSortNamed', { name })}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onSelect}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-1.5 pr-3.5 text-left text-[13px] font-medium"
      >
        <span className="truncate">{name}</span>
        <span className="ml-auto text-[10px] text-fg-subtle">{linkCount}</span>
        {!category.visible ? <EyeOff className="size-3 text-fg-subtle" /> : null}
      </button>
    </div>
  )
}
