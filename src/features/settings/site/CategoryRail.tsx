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
      <SettingsActionRow icon={<Plus />} label="新建分类" onClick={onCreate} />
      {missingSeedCount > 0 ? (
        <SettingsActionRow
          icon={<RotateCcw />}
          label="恢复内置分类"
          onClick={onRestoreDefaults}
        />
      ) : null}
    </>
  )
}
