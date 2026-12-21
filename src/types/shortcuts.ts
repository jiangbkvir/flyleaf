export type WorkspaceShortcutAction = 'previous' | 'next' | 'focusSearch'

export type ShortcutModifier = 'ctrl' | 'alt' | 'shift' | 'meta'

export interface ShortcutBinding {
  key: string
  modifiers: ShortcutModifier[]
}

export type WorkspaceShortcutSettings = Partial<
  Record<WorkspaceShortcutAction, ShortcutBinding | null>
>
