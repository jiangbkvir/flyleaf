import {
  DndContext,
  closestCenter,
  type DragEndEvent,
  type SensorDescriptor,
  type SensorOptions,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { SettingsActionRow } from '@/components/settings/SettingsSection'
import { useI18n } from '@/lib/i18n'
import type { LinkItem } from '@/types'
import { SortableLinkRow } from './SortableLinkRow'

interface LinkListCardProps {
  links: LinkItem[]
  sensors: SensorDescriptor<SensorOptions>[]
  onDragEnd: (event: DragEndEvent) => void
  onEdit: (link: LinkItem) => void
  onDelete: (link: LinkItem) => void
  onToggle: (id: string) => void
  onAdd: () => void
}

export function LinkListCard({
  links,
  sensors,
  onDragEnd,
  onEdit,
  onDelete,
  onToggle,
  onAdd,
}: LinkListCardProps) {
  const { t } = useI18n()

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext
          items={links.map((link) => link.id)}
          strategy={verticalListSortingStrategy}
        >
          {links.map((link) => (
            <SortableLinkRow
              key={link.id}
              link={link}
              onEdit={() => onEdit(link)}
              onDelete={() => onDelete(link)}
              onToggle={() => onToggle(link.id)}
            />
          ))}
        </SortableContext>
      </DndContext>
      {links.length === 0 ? (
        <div className="flex min-h-11 items-center justify-center px-3.5 text-[11px] text-fg-subtle">
          {t('settingsSite.emptyLinks')}
        </div>
      ) : null}
      <SettingsActionRow
        icon={<Plus />}
        label={t('settingsSite.addLink')}
        onClick={onAdd}
      />
    </>
  )
}
