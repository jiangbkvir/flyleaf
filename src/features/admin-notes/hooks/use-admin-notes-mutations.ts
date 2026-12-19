import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  createAdminNote,
  deleteAdminNote,
  getAdminNotes,
  updateAdminNote,
} from '@/lib/api/admin-notes'
import { useI18n } from '@/lib/i18n'
import type {
  CreateAdminNoteInput,
  UpdateAdminNoteInput,
} from '@/lib/api/admin-notes'
import type { AdminNote, AdminNotesSnapshot } from '@/types'
import {
  adminNotesErrorMessage,
  isAdminNotesConflict,
  isAdminNotesNotFound,
  isAdminNotesPermissionError,
} from '../model/errors'
import type { BoardPoint } from '../model/note-board'

interface AdminNotesMutationSource {
  refresh: () => Promise<void>
  commitSnapshot: (
    snapshot: AdminNotesSnapshot,
    fetchedAt?: number,
    persist?: boolean,
    allowRevisionRollback?: boolean,
  ) => boolean
  peekSnapshot: () => AdminNotesSnapshot | null
  isMounted: () => boolean
}

interface UseAdminNotesMutationsOptions extends AdminNotesMutationSource {
  accountKey: string
}

const MOVE_CONFLICT_RETRIES = 3

interface ExecuteOptions {
  allowRevisionRollback?: boolean
  refreshAfterCommit?: boolean
}

function mergeNote(snapshot: AdminNotesSnapshot | null, note: AdminNote) {
  return [
    note,
    ...(snapshot?.notes ?? []).filter((existing) => existing.id !== note.id),
  ]
}

export function useAdminNotesMutations({
  accountKey,
  refresh,
  commitSnapshot,
  peekSnapshot,
  isMounted,
}: UseAdminNotesMutationsOptions) {
  const { t } = useI18n()
  const [writeError, setWriteError] = useState<string | null>(null)
  const [conflict, setConflict] = useState(false)
  const [pending, setPending] = useState(false)
  const [permissionLost, setPermissionLost] = useState(false)

  useEffect(() => {
    setPermissionLost(false)
  }, [accountKey])

  const execute = useCallback(
    async (
      operation: () => Promise<AdminNotesSnapshot>,
      fallback: string,
      options: ExecuteOptions = {},
    ) => {
      setPending(true)
      setWriteError(null)
      setConflict(false)
      try {
        const next = await operation()
        if (!isMounted()) return false
        const committed = commitSnapshot(
          next,
          Date.now(),
          true,
          options.allowRevisionRollback,
        )
        if (options.refreshAfterCommit || !committed) {
          void refresh()
        }
        return true
      } catch (reason) {
        if (!isMounted()) return false
        if (isAdminNotesPermissionError(reason)) setPermissionLost(true)
        if (isAdminNotesConflict(reason)) {
          setConflict(true)
          void refresh()
        }
        setWriteError(adminNotesErrorMessage(reason, fallback, t))
        return false
      } finally {
        if (isMounted()) setPending(false)
      }
    },
    [commitSnapshot, isMounted, refresh, t],
  )

  const create = useCallback(
    (input: CreateAdminNoteInput) =>
      execute(async () => {
        const result = await createAdminNote(input)
        return {
          notes: mergeNote(peekSnapshot(), result.note),
          revision: result.revision,
        }
      }, t('adminNotes.errors.create')),
    [execute, peekSnapshot, t],
  )

  const update = useCallback(
    (id: string, input: UpdateAdminNoteInput) =>
      execute(async () => {
        const result = await updateAdminNote(id, input)
        return {
          notes: mergeNote(peekSnapshot(), result.note),
          revision: result.revision,
        }
      }, t('adminNotes.errors.update')),
    [execute, peekSnapshot, t],
  )

  const move = useCallback(
    async (id: string, point: BoardPoint, version: number) => {
      setPending(true)
      setWriteError(null)
      setConflict(false)
      let latestSnapshot = peekSnapshot()
      let currentVersion = version
      try {
        for (let attempt = 0; attempt < MOVE_CONFLICT_RETRIES; attempt += 1) {
          try {
            const result = await updateAdminNote(id, {
              style: { x: point.x, y: point.y },
              version: currentVersion,
            })
            if (!isMounted()) return false
            commitSnapshot({
              notes: mergeNote(latestSnapshot, result.note),
              revision: result.revision,
            })
            return true
          } catch (reason) {
            if (
              !isAdminNotesConflict(reason) ||
              attempt === MOVE_CONFLICT_RETRIES - 1
            ) {
              throw reason
            }
            const latest = await getAdminNotes()
            if (!isMounted()) return false
            latestSnapshot = latest
            commitSnapshot(latest, Date.now(), true, true)
            const note = latest.notes.find((entry) => entry.id === id)
            if (!note || note.version === currentVersion) throw reason
            currentVersion = note.version
          }
        }
        return false
      } catch (reason) {
        if (!isMounted()) return false
        if (isAdminNotesPermissionError(reason)) setPermissionLost(true)
        toast.error(
          adminNotesErrorMessage(
            reason,
            t('adminNotes.errors.move'),
            t,
          ),
        )
        return false
      } finally {
        if (isMounted()) setPending(false)
      }
    },
    [commitSnapshot, isMounted, peekSnapshot, t],
  )

  const remove = useCallback(
    (id: string, version: number) =>
      execute(async () => {
        let revision: number
        try {
          const result = await deleteAdminNote(id, version)
          revision = result.revision
        } catch (reason) {
          if (!isAdminNotesNotFound(reason)) throw reason
          revision = peekSnapshot()?.revision ?? 0
        }
        return {
          notes: (peekSnapshot()?.notes ?? []).filter((note) => note.id !== id),
          revision,
        }
      }, t('adminNotes.errors.remove'), {
        allowRevisionRollback: true,
        refreshAfterCommit: true,
      }),
    [execute, peekSnapshot, t],
  )

  const clearWriteError = useCallback(() => {
    setWriteError(null)
    setConflict(false)
  }, [])

  return {
    writeError,
    conflict,
    pending,
    permissionLost,
    create,
    update,
    move,
    remove,
    clearWriteError,
  }
}
