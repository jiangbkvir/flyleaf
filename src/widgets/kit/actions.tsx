import { createContext, useContext } from 'react'

export interface WidgetActionsContextValue {
  openSettings?: () => void
  openInlineSettings?: () => void
  closeInlineSettings?: () => void
  inlineSettingsOpen?: boolean
}

export const WidgetActionsContext =
  createContext<WidgetActionsContextValue>({})

export function useWidgetActions() {
  return useContext(WidgetActionsContext)
}
