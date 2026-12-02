import { useCallback, type Dispatch, type SetStateAction } from 'react'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { createId } from '@/lib/utils'
import type { SearchEngine, Settings } from '@/types'

export function useEnginesSlice(
  setEnginesState: Dispatch<SetStateAction<SearchEngine[]>>,
  setSettingsState: Dispatch<SetStateAction<Settings>>,
) {
  const addEngine = useCallback(
    (input: Pick<SearchEngine, 'name' | 'category' | 'urlTemplate' | 'host'>) => {
      const name = input.name.trim()
      const urlTemplate = input.urlTemplate.trim()
      if (!name || !urlTemplate.includes('{q}')) return
      setEnginesState((current) => [
        ...current,
        {
          id: createId('engine'),
          name,
          category: input.category,
          urlTemplate,
          host: input.host?.trim() || undefined,
          builtin: false,
          enabled: true,
          order: current.length,
        },
      ])
    },
    [setEnginesState],
  )

  const updateEngine = useCallback((id: string, patch: Partial<SearchEngine>) => {
    setEnginesState((current) =>
      current.map((engine) => (engine.id === id ? { ...engine, ...patch, id } : engine)),
    )
  }, [setEnginesState])

  const deleteEngine = useCallback((id: string) => {
    setEnginesState((current) =>
      current
        .filter((engine) => engine.id !== id || engine.builtin)
        .map((engine, index) => ({ ...engine, order: index })),
    )
  }, [setEnginesState])

  const toggleEngine = useCallback((id: string) => {
    setEnginesState((current) =>
      current.map((engine) =>
        engine.id === id ? { ...engine, enabled: !engine.enabled } : engine,
      ),
    )
  }, [setEnginesState])

  const moveEngine = useCallback((id: string, toIndex: number) => {
    setEnginesState((current) => {
      const index = current.findIndex((engine) => engine.id === id)
      if (index < 0) return current
      const next = [...current]
      const [moved] = next.splice(index, 1)
      next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, moved)
      return next.map((engine, order) => ({ ...engine, order }))
    })
  }, [setEnginesState])

  const restoreEngines = useCallback(() => {
    setEnginesState(BUILTIN_ENGINES.map((engine) => ({ ...engine })))
    setSettingsState((current) => ({
      ...current,
      search: { ...current.search, engineId: 'baidu' },
    }))
  }, [setEnginesState, setSettingsState])

  return {
    addEngine,
    updateEngine,
    deleteEngine,
    toggleEngine,
    moveEngine,
    restoreEngines,
  }
}
