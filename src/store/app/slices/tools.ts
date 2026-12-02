import { useCallback, type Dispatch, type SetStateAction } from 'react'
import type { ToolCardConfig, ToolsData } from '@/types'

export function useToolsSlice(setToolsState: Dispatch<SetStateAction<ToolsData>>) {
  const setTools = useCallback(
    (updater: ToolsData | ((current: ToolsData) => ToolsData)) => {
      setToolsState((current) =>
        typeof updater === 'function' ? updater(current) : updater,
      )
    },
    [setToolsState],
  )

  const updateToolCard = useCallback(
    (instanceId: string, type: string, patch: Record<string, unknown>) => {
      setToolsState((current) => {
        const existing = current.cards[instanceId]
        const config: ToolCardConfig = {
          type,
          data: { ...(existing?.type === type ? existing.data : {}), ...patch },
        }
        return {
          ...current,
          cards: { ...current.cards, [instanceId]: config },
        }
      })
    },
    [setToolsState],
  )

  const replaceToolCard = useCallback(
    (instanceId: string, type: string, data: Record<string, unknown>) => {
      setToolsState((current) => ({
        ...current,
        cards: {
          ...current.cards,
          [instanceId]: { type, data: { ...data } },
        },
      }))
    },
    [setToolsState],
  )

  const duplicateToolCard = useCallback((sourceId: string, targetId: string) => {
    setToolsState((current) => {
      const source = current.cards[sourceId]
      if (!source) return current
      return {
        ...current,
        cards: {
          ...current.cards,
          [targetId]: {
            type: source.type,
            data: JSON.parse(JSON.stringify(source.data)) as Record<string, unknown>,
          },
        },
      }
    })
  }, [setToolsState])

  const removeToolCard = useCallback((instanceId: string) => {
    setToolsState((current) => {
      if (!current.cards[instanceId]) return current
      const cards = { ...current.cards }
      delete cards[instanceId]
      return { ...current, cards }
    })
  }, [setToolsState])

  return {
    setTools,
    updateToolCard,
    replaceToolCard,
    duplicateToolCard,
    removeToolCard,
  }
}
