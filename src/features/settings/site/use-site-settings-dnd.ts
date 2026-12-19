import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { BookmarkCategory, BookmarkGroup } from '@/types'

interface UseSiteSettingsDndOptions {
  categories: BookmarkCategory[]
  moveCategory: (id: string, toIndex: number) => void
  moveLink: (linkId: string, toGroupId: string, toIndex: number) => void
}

export function useSiteSettingsDnd({
  categories,
  moveCategory,
  moveLink,
}: UseSiteSettingsDndOptions) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function onCategoryDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const overIndex = categories.findIndex((category) => category.id === over.id)
    if (overIndex < 0) return
    moveCategory(String(active.id), overIndex)
  }

  function onLinkDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    const sourceGroup = categories
      .flatMap((category) => category.groups)
      .find((group) => group.links.some((link) => link.id === activeId))
    if (!sourceGroup) return

    const targetGroup: BookmarkGroup | undefined = categories
      .flatMap((category) => category.groups)
      .find((group) => group.links.some((link) => link.id === overId))
    if (!targetGroup) return
    let targetIndex = targetGroup.links.findIndex((link) => link.id === overId)
    if (targetGroup.id === sourceGroup.id) {
      const sourceIndex = sourceGroup.links.findIndex((link) => link.id === activeId)
      if (sourceIndex < targetIndex) targetIndex -= 1
      if (sourceIndex === targetIndex) return
    }
    moveLink(activeId, targetGroup.id, Math.max(0, targetIndex))
  }

  return { sensors, onCategoryDragEnd, onLinkDragEnd }
}
