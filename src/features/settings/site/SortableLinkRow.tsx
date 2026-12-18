import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, Trash2 } from 'lucide-react'
import { LinkIcon } from '@/components/LinkIcon'
import { Switch } from '@/components/ui/switch'
import type { LinkItem } from '@/types'
import { cn, hostnameOf } from '@/lib/utils'

export function SortableLinkRow({
  link,
  onEdit,
  onDelete,
  onToggle,
}: {
  link: LinkItem
  onEdit: () => void
  onDelete: () => void
  onToggle: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: link.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2 rounded-lg border border-transparent px-1 py-1.5 transition hover:border-[var(--line)] hover:bg-tile',
        isDragging && 'z-20 border-accent/40 bg-tile shadow-lg',
        !link.visible && 'opacity-45',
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
      <LinkIcon link={link} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] font-medium text-fg">{link.title}</p>
        <p className="truncate text-[10px] text-fg-subtle">{hostnameOf(link.url) || link.url}</p>
      </div>
      <Switch checked={link.visible} onCheckedChange={onToggle} aria-label="在首页显示" />
      <button
        type="button"
        onClick={onEdit}
        className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
        aria-label="编辑"
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition hover:bg-red-500/10 hover:text-red-500"
        aria-label="删除"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  )
}
