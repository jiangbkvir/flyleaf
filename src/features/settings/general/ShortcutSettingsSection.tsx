import { useCallback, useEffect, useState } from 'react'
import {
  SettingsCard,
  SettingsRow,
  SettingsRowList,
  SettingsSection,
} from '@/components/settings/SettingsSection'
import { useApp } from '@/store/app-store'
import { useI18n } from '@/lib/i18n'
import {
  DEFAULT_WORKSPACE_SHORTCUTS,
  WORKSPACE_SHORTCUT_ACTIONS,
  findShortcutConflict,
  resetAllShortcuts,
  resetShortcutBinding,
  resolveWorkspaceShortcuts,
  setShortcutBinding,
  shortcutBindingFromEvent,
  shortcutBindingParts,
  shortcutBindingsEqual,
} from '@/lib/model/workspace/shortcuts'
import type {
  ShortcutBinding,
  WorkspaceShortcutAction,
  WorkspaceShortcutSettings,
} from '@/types'
import { cn } from '@/lib/utils'

const MODIFIER_KEYS = new Set(['Alt', 'Control', 'Meta', 'Shift'])

function ShortcutKeys({ binding }: { binding: ShortcutBinding }) {
  return (
    <span className="flex items-center justify-end gap-1">
      {shortcutBindingParts(binding).map((part, index) => (
        <kbd
          key={`${part}-${index}`}
          className="min-w-6 rounded-md border border-[var(--line)] bg-tile/80 px-1.5 py-0.5 text-center font-mono text-[11px] font-medium text-fg"
        >
          {part}
        </kbd>
      ))}
    </span>
  )
}

export function ShortcutSettingsSection() {
  const { settings, setSettings } = useApp()
  const { t } = useI18n()
  const shortcuts = resolveWorkspaceShortcuts(settings.shortcuts)
  const [recording, setRecording] = useState<WorkspaceShortcutAction | null>(null)
  const [message, setMessage] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)

  const actionLabel = useCallback(
    (action: WorkspaceShortcutAction) => t(`workspaceShortcuts.${action}`),
    [t],
  )

  const updateShortcuts = useCallback(
    (
      updater: (
        current: WorkspaceShortcutSettings | undefined,
      ) => WorkspaceShortcutSettings,
    ) => {
      setSettings((current) => ({
        ...current,
        shortcuts: updater(current.shortcuts),
      }))
    },
    [setSettings],
  )

  useEffect(() => {
    if (!recording) return
    const activeRecording = recording

    function handleKeyDown(event: KeyboardEvent) {
      event.preventDefault()
      event.stopPropagation()
      if (event.isComposing) return
      if (event.key === 'Escape') {
        setRecording(null)
        setMessage(null)
        return
      }
      if (MODIFIER_KEYS.has(event.key)) return

      const binding = shortcutBindingFromEvent(event)
      if (!binding) {
        setMessage({
          tone: 'error',
          text: t('workspaceShortcuts.invalid'),
        })
        return
      }

      const conflict = findShortcutConflict(
        settings.shortcuts,
        activeRecording,
        binding,
      )
      if (conflict) {
        setMessage({
          tone: 'error',
          text: t('workspaceShortcuts.conflict', {
            action: actionLabel(conflict),
          }),
        })
        return
      }

      updateShortcuts((current) =>
        setShortcutBinding(current, activeRecording, binding),
      )
      setRecording(null)
      setMessage({
        tone: 'success',
        text: t('workspaceShortcuts.saved', {
          action: actionLabel(activeRecording),
        }),
      })
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [actionLabel, recording, settings.shortcuts, t, updateShortcuts])

  return (
    <SettingsSection
      title={t('workspaceShortcuts.title')}
      description={t('workspaceShortcuts.description')}
    >
      <SettingsCard>
        <SettingsRowList>
          {WORKSPACE_SHORTCUT_ACTIONS.map((action) => {
            const binding = shortcuts[action]
            const isRecording = recording === action
            return (
              <SettingsRow
                key={action}
                label={actionLabel(action)}
                description={t(`workspaceShortcuts.${action}Description`)}
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-shortcut-recorder={isRecording ? 'active' : undefined}
                    aria-label={t('workspaceShortcuts.recordAction', {
                      action: actionLabel(action),
                    })}
                    aria-pressed={isRecording}
                    onClick={() => {
                      setRecording(isRecording ? null : action)
                      setMessage(null)
                    }}
                    className={cn(
                      'min-w-20 rounded-lg border px-2 py-1.5 text-right text-[11px] transition-colors',
                      isRecording
                        ? 'border-accent bg-accent/12 text-accent'
                        : 'border-[var(--line)] bg-tile/65 text-fg hover:border-accent/50',
                    )}
                  >
                    {isRecording ? (
                      t('workspaceShortcuts.recording')
                    ) : binding ? (
                      <ShortcutKeys binding={binding} />
                    ) : (
                      t('workspaceShortcuts.unbound')
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!binding}
                    aria-label={t('workspaceShortcuts.clearAction', {
                      action: actionLabel(action),
                    })}
                    title={t('workspaceShortcuts.clear')}
                    onClick={() => {
                      updateShortcuts((current) =>
                        setShortcutBinding(current, action, null),
                      )
                      setRecording(null)
                      setMessage({
                        tone: 'success',
                        text: t('workspaceShortcuts.cleared', {
                          action: actionLabel(action),
                        }),
                      })
                    }}
                    className="rounded-md px-2 py-1 text-[10px] text-fg-subtle transition-colors hover:bg-tile hover:text-fg disabled:pointer-events-none disabled:opacity-35"
                  >
                    {t('workspaceShortcuts.clear')}
                  </button>
                  <button
                    type="button"
                    disabled={shortcutBindingsEqual(
                      binding,
                      DEFAULT_WORKSPACE_SHORTCUTS[action],
                    )}
                    aria-label={t('workspaceShortcuts.resetAction', {
                      action: actionLabel(action),
                    })}
                    title={t('workspaceShortcuts.reset')}
                    onClick={() => {
                      updateShortcuts((current) =>
                        resetShortcutBinding(current, action),
                      )
                      setRecording(null)
                      setMessage({
                        tone: 'success',
                        text: t('workspaceShortcuts.resetDone'),
                      })
                    }}
                    className="rounded-md px-2 py-1 text-[10px] text-fg-subtle transition-colors hover:bg-tile hover:text-fg disabled:pointer-events-none disabled:opacity-35"
                  >
                    {t('workspaceShortcuts.reset')}
                  </button>
                </div>
              </SettingsRow>
            )
          })}
        </SettingsRowList>
      </SettingsCard>
      <div className="flex min-h-6 items-center justify-between gap-3 px-1">
        <p
          className={cn(
            'text-[11px] leading-relaxed',
            message?.tone === 'error'
              ? 'text-red-400'
              : message?.tone === 'success'
                ? 'text-accent'
                : 'text-fg-subtle',
          )}
          role="status"
          aria-live="polite"
        >
          {message?.text ??
            (recording
              ? t('workspaceShortcuts.recordingDescription')
              : t('workspaceShortcuts.hint'))}
        </p>
        <button
          type="button"
          onClick={() => {
            updateShortcuts(() => resetAllShortcuts())
            setRecording(null)
            setMessage({
              tone: 'success',
              text: t('workspaceShortcuts.resetDone'),
            })
          }}
          className="shrink-0 rounded-md px-2 py-1 text-[10px] text-fg-subtle transition-colors hover:bg-tile hover:text-fg"
        >
          {t('workspaceShortcuts.resetAll')}
        </button>
      </div>
    </SettingsSection>
  )
}
