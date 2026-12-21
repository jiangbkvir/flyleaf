import { useEffect } from 'react'
import { isWorkspaceShortcutBlocked } from '@/lib/platform/workspace-shortcuts'
import { matchWorkspaceShortcut } from '@/lib/model/workspace/shortcuts'
import type {
  WorkspaceShortcutAction,
  WorkspaceShortcutSettings,
} from '@/types'

export function useWorkspaceShortcuts({
  settings,
  onAction,
}: {
  settings?: WorkspaceShortcutSettings
  onAction: (action: WorkspaceShortcutAction) => void
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat || isWorkspaceShortcutBlocked(event)) return
      const action = matchWorkspaceShortcut(settings, event)
      if (!action) return
      event.preventDefault()
      onAction(action)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onAction, settings])
}
