import {
  DndContext,
  closestCenter,
  type DragEndEvent,
  type SensorDescriptor,
  type SensorOptions,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus, RotateCcw } from 'lucide-react'
import { SettingsActionRow } from '@/components/settings/SettingsSection'
import { useI18n } from '@/lib/i18n'
import type { BookmarkCategory } from '@/types'
import { SortableCategoryRow } from './SortableCategoryRow'

interface CategoryRailProps {
  categories: BookmarkCategory[]
  selectedCategoryId: string
  sensors: SensorDescriptor<SensorOptions>[]
  missingSeedCount: number
  onDragEnd: (event: DragEndEvent) => void
  onSelect: (id: string) => void
  onCreate: () => void
  onRestoreDefaults: () => void
}

export function CategoryRail({
  categories,
  selectedCategoryId,
  sensors,
  missingSeedCount,
  onDragEnd,
  onSelect,
  onCreate,
  onRestoreDefaults,
}: CategoryRailProps) {
  const { t } = useI18n()

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext
          items={categories.map((category) => category.id)}
          strategy={verticalListSortingStrategy}
        >
          {categories.map((category) => (
            <SortableCategoryRow
              key={category.id}
              category={category}
              selected={selectedCategoryId === category.id}
              linkCount={category.groups.reduce(
                (sum, group) => sum + group.links.length,
                0,
              )}
              onSelect={() => onSelect(category.id)}
            />
          ))}
        </SortableContext>
      </DndContext>
      <SettingsActionRow
        icon={<Plus />}
        label={t('settingsSite.createCategory')}
        onClick={onCreate}
      />
      {missingSeedCount > 0 ? (
        <SettingsActionRow
          icon={<RotateCcw />}
          label={t('settingsSite.restoreBuiltIn')}
          onClick={onRestoreDefaults}
        />
      ) : null}
    </>
  )
}
