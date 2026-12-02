import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useApp } from '@/store/app-store'

interface WidgetCardContextValue {
  instanceId: string
  type: string
  data: Record<string, unknown>
  update: (patch: Record<string, unknown>) => void
}

const WidgetCardContext = createContext<WidgetCardContextValue | null>(null)

export function WidgetCardProvider({
  instanceId,
  type,
  children,
}: {
  instanceId: string
  type: string
  children: ReactNode
}) {
  const { tools, updateToolCard } = useApp()
  const card = tools.cards[instanceId]
  const data = useMemo(
    () => (card?.type === type ? card.data : {}),
    [card, type],
  )
  const update = useCallback(
    (patch: Record<string, unknown>) => updateToolCard(instanceId, type, patch),
    [instanceId, type, updateToolCard],
  )
  const value = useMemo(
    () => ({ instanceId, type, data, update }),
    [instanceId, type, data, update],
  )
  return <WidgetCardContext.Provider value={value}>{children}</WidgetCardContext.Provider>
}

export function useWidgetCard<T extends Record<string, unknown>>(
  defaults: T,
): {
  data: T
  stored: Partial<T>
  update: (patch: Partial<T>) => void
} {
  const context = useContext(WidgetCardContext)
  const [fallback, setFallback] = useState<Record<string, unknown>>({})
  const raw = context?.data ?? fallback
  const data = useMemo(() => ({ ...defaults, ...raw }) as T, [defaults, raw])
  const update = useCallback(
    (patch: Partial<T>) => {
      if (context) {
        context.update(patch as Record<string, unknown>)
        return
      }
      setFallback((current) => ({ ...current, ...patch }))
    },
    [context],
  )
  return { data, stored: raw as Partial<T>, update }
}

