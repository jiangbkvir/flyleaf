import type {
  ShortcutBinding,
  ShortcutModifier,
  WorkspaceShortcutAction,
  WorkspaceShortcutSettings,
} from '@/types'

export const WORKSPACE_SHORTCUT_ACTIONS: WorkspaceShortcutAction[] = [
  'previous',
  'next',
  'focusSearch',
]

const MODIFIER_ORDER: ShortcutModifier[] = ['ctrl', 'alt', 'shift', 'meta']
const NON_BINDABLE_KEYS = new Set([
  'Alt',
  'AltGraph',
  'CapsLock',
  'Control',
  'Fn',
  'FnLock',
  'Meta',
  'NumLock',
  'OS',
  'ScrollLock',
  'Shift',
  'Symbol',
  'SymbolLock',
])

export const DEFAULT_WORKSPACE_SHORTCUTS: Record<
  WorkspaceShortcutAction,
  ShortcutBinding
> = {
  previous: { key: 'ArrowLeft', modifiers: [] },
  next: { key: 'ArrowRight', modifiers: [] },
  focusSearch: { key: '/', modifiers: [] },
}

type KeyboardLike = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'
>

export type ResolvedWorkspaceShortcuts = Record<
  WorkspaceShortcutAction,
  ShortcutBinding | null
>

function normalizeKey(key: string) {
  if (key === ' ') return 'Space'
  return key.length === 1 && /[a-z]/i.test(key) ? key.toLowerCase() : key
}

function normalizeModifiers(modifiers: ShortcutModifier[]) {
  const unique = new Set(modifiers)
  return MODIFIER_ORDER.filter((modifier) => unique.has(modifier))
}

export function normalizeShortcutBinding(
  binding: ShortcutBinding,
): ShortcutBinding {
  return {
    key: normalizeKey(binding.key),
    modifiers: normalizeModifiers(binding.modifiers),
  }
}

export function resolveWorkspaceShortcuts(
  settings?: WorkspaceShortcutSettings,
): ResolvedWorkspaceShortcuts {
  return {
    previous:
      settings?.previous === undefined
        ? DEFAULT_WORKSPACE_SHORTCUTS.previous
        : settings.previous,
    next:
      settings?.next === undefined
        ? DEFAULT_WORKSPACE_SHORTCUTS.next
        : settings.next,
    focusSearch:
      settings?.focusSearch === undefined
        ? DEFAULT_WORKSPACE_SHORTCUTS.focusSearch
        : settings.focusSearch,
  }
}

export function shortcutBindingFromEvent(
  event: KeyboardLike,
): ShortcutBinding | null {
  if (!event.key || NON_BINDABLE_KEYS.has(event.key) || event.key === 'Dead') {
    return null
  }
  const key = normalizeKey(event.key)
  if (key === 'Unidentified' || key === 'Process') return null
  const modifiers: ShortcutModifier[] = []
  if (event.ctrlKey) modifiers.push('ctrl')
  if (event.altKey) modifiers.push('alt')
  if (event.shiftKey) modifiers.push('shift')
  if (event.metaKey) modifiers.push('meta')
  return { key, modifiers }
}

export function shortcutBindingsEqual(
  left: ShortcutBinding | null | undefined,
  right: ShortcutBinding | null | undefined,
) {
  if (!left || !right) return left === right
  const normalizedLeft = normalizeShortcutBinding(left)
  const normalizedRight = normalizeShortcutBinding(right)
  return (
    normalizedLeft.key === normalizedRight.key &&
    normalizedLeft.modifiers.length === normalizedRight.modifiers.length &&
    normalizedLeft.modifiers.every(
      (modifier, index) => modifier === normalizedRight.modifiers[index],
    )
  )
}

export function findShortcutConflict(
  settings: WorkspaceShortcutSettings | undefined,
  action: WorkspaceShortcutAction,
  binding: ShortcutBinding,
): WorkspaceShortcutAction | null {
  const shortcuts = resolveWorkspaceShortcuts(settings)
  return (
    WORKSPACE_SHORTCUT_ACTIONS.find(
      (candidate) =>
        candidate !== action &&
        shortcutBindingsEqual(shortcuts[candidate], binding),
    ) ?? null
  )
}

export function setShortcutBinding(
  settings: WorkspaceShortcutSettings | undefined,
  action: WorkspaceShortcutAction,
  binding: ShortcutBinding | null,
): WorkspaceShortcutSettings {
  return {
    ...resolveWorkspaceShortcuts(settings),
    [action]: binding ? normalizeShortcutBinding(binding) : null,
  }
}

export function resetShortcutBinding(
  settings: WorkspaceShortcutSettings | undefined,
  action: WorkspaceShortcutAction,
): WorkspaceShortcutSettings {
  const shortcuts = { ...resolveWorkspaceShortcuts(settings) }
  delete shortcuts[action]
  return shortcuts
}

export function resetAllShortcuts(): WorkspaceShortcutSettings {
  return {}
}

export function matchWorkspaceShortcut(
  settings: WorkspaceShortcutSettings | undefined,
  event: KeyboardLike,
): WorkspaceShortcutAction | null {
  const binding = shortcutBindingFromEvent(event)
  if (!binding) return null
  const shortcuts = resolveWorkspaceShortcuts(settings)
  return (
    WORKSPACE_SHORTCUT_ACTIONS.find((action) =>
      shortcutBindingsEqual(shortcuts[action], binding),
    ) ?? null
  )
}

const DISPLAY_KEYS: Record<string, string> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Backspace: '⌫',
  Delete: 'Del',
  Enter: 'Enter',
  Escape: 'Esc',
  Space: '␣',
  Tab: 'Tab',
}

export function shortcutBindingParts(binding: ShortcutBinding) {
  const normalized = normalizeShortcutBinding(binding)
  const modifiers: Record<ShortcutModifier, string> = {
    ctrl: 'Ctrl',
    alt: 'Alt',
    shift: 'Shift',
    meta: '⌘',
  }
  return [
    ...normalized.modifiers.map((modifier) => modifiers[modifier]),
    DISPLAY_KEYS[normalized.key] ?? normalized.key.toUpperCase(),
  ]
}
