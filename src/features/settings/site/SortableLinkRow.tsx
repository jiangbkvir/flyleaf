import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, Trash2 } from 'lucide-react'
import { LinkIcon } from '@/components/LinkIcon'
import { Switch } from '@/components/ui/switch'
import type { LinkItem } from '@/types'
import { cn, hostnameOf } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import { siteLinkTitle } from '@/lib/model/bookmarks/site-display'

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
  const { t } = useI18n()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: link.id,
  })
  const title = siteLinkTitle(t, link)

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex min-h-11 items-center gap-2 px-3.5 transition-colors hover:bg-tile/50',
        isDragging && 'z-20 bg-tile shadow-lg ring-1 ring-inset ring-accent/40',
        !link.visible && 'opacity-45',
      )}
    >
      <button
        type="button"
        className="flex size-11 shrink-0 cursor-grab items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-tile hover:text-fg active:cursor-grabbing sm:size-7"
        aria-label={t('settingsEngine.dragSort')}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <LinkIcon link={link} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] font-medium text-fg">{title}</p>
        <p className="truncate text-[10px] text-fg-subtle">{hostnameOf(link.url) || link.url}</p>
      </div>
      <Switch
        checked={link.visible}
        onCheckedChange={onToggle}
        aria-label={t('settingsSite.showOnHome')}
      />
      <button
        type="button"
        onClick={onEdit}
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg sm:size-7"
        aria-label={t('common.edit')}
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-fg-subtle transition hover:bg-red-500/10 hover:text-red-500 sm:size-7"
        aria-label={t('common.delete')}
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  )
}
