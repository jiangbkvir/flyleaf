import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, Star, Trash2 } from 'lucide-react'
import { EngineIcon } from '@/components/EngineIcon'
import { Switch } from '@/components/ui/switch'
import type { SearchEngine } from '@/types'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import {
  engineCategoryLabel,
  engineDisplayName,
} from '@/lib/model/search/engine-display'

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
  const { t } = useI18n()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: engine.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex min-h-11 items-center gap-2 px-3.5 transition-colors hover:bg-tile/50',
        isDragging && 'z-20 bg-tile opacity-95 shadow-lg ring-1 ring-inset ring-accent/40',
      )}
    >
      <button
        type="button"
        className="flex size-11 shrink-0 cursor-grab items-center justify-center rounded-lg text-fg-subtle transition-colors hover:text-fg active:cursor-grabbing sm:size-7"
        aria-label={t('settingsEngine.dragSort')}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <EngineIcon
        host={engine.host}
        name={engineDisplayName(t, engine)}
        color={engine.color}
        className="size-5"
      />
      <button type="button" onClick={onActivate} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[13px] font-medium text-fg">
          {engineDisplayName(t, engine)}
        </span>
        <span className="block truncate text-[10px] text-fg-subtle">
          {engineCategoryLabel(t, engine.category)}
        </span>
      </button>
      {active ? <Star className="size-3.5 fill-current text-accent" /> : null}
      {!engine.builtin ? (
        <button
          type="button"
          onClick={onEdit}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-fg-subtle transition hover:bg-black/10 hover:text-fg sm:size-7"
          aria-label={t('common.edit')}
        >
          <Pencil className="size-3.5" />
        </button>
      ) : null}
      {!engine.builtin ? (
        <button
          type="button"
          onClick={onDelete}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-fg-subtle transition hover:bg-red-500/10 hover:text-red-500 sm:size-7"
          aria-label={t('common.delete')}
        >
          <Trash2 className="size-3.5" />
        </button>
      ) : null}
      <Switch
        checked={engine.enabled}
        onCheckedChange={onToggle}
        aria-label={t('settingsEngine.enable')}
      />
    </div>
  )
}
