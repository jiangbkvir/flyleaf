import { useMemo, useState } from 'react'
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useApp } from '@/store/app-store'

export function useEngineSettings() {
  const { engines, moveEngine, toggleEngine, updateSearch } = useApp()
  const [filter, setFilter] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const sorted = useMemo(
    () =>
      [...engines]
        .sort((a, b) => a.order - b.order)
        .filter(
          (engine) =>
            !filter.trim() || engine.name.toLowerCase().includes(filter.trim().toLowerCase()),
        ),
    [engines, filter],
  )

  const enabled = sorted.filter((engine) => engine.enabled)
  const hidden = sorted.filter((engine) => !engine.enabled)

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const overEngine = engines.find((engine) => engine.id === over.id)
    if (overEngine) moveEngine(String(active.id), overEngine.order)
  }

  return {
    filter,
    setFilter,
    sensors,
    enabled,
    hidden,
    onDragEnd,
    toggleEngine,
    activateEngine: (id: string) => updateSearch({ engineId: id }),
  }
}
