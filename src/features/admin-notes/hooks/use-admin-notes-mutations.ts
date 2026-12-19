import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  createAdminNote,
  deleteAdminNote,
  updateAdminNote,
} from '@/lib/api/admin-notes'
import type { AdminNote, AdminNotesSnapshot } from '@/types'
import {
  adminNotesErrorMessage,
  isAdminNotesConflict,
  isAdminNotesPermissionError,
} from '../model/errors'

interface AdminNotesMutationSource {
  refresh: () => Promise<void>
  commitSnapshot: (
    snapshot: AdminNotesSnapshot,
    fetchedAt?: number,
    persist?: boolean,
  ) => boolean
  peekSnapshot: () => AdminNotesSnapshot | null
  isMounted: () => boolean
}

interface UseAdminNotesMutationsOptions extends AdminNotesMutationSource {
  accountKey: string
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
  const [writeError, setWriteError] = useState<string | null>(null)
  const [conflict, setConflict] = useState(false)
  const [pending, setPending] = useState(false)
  const [permissionLost, setPermissionLost] = useState(false)

  useEffect(() => {
    setPermissionLost(false)
  }, [accountKey])

  const execute = useCallback(
    async (operation: () => Promise<AdminNotesSnapshot>, fallback: string) => {
      setPending(true)
      setWriteError(null)
      setConflict(false)
      try {
        const next = await operation()
        if (!isMounted()) return false
        commitSnapshot(next)
        return true
      } catch (reason) {
        if (!isMounted()) return false
        if (isAdminNotesPermissionError(reason)) setPermissionLost(true)
        if (isAdminNotesConflict(reason)) {
          setConflict(true)
          toast.error('留言已在其他设备更新，正在刷新最新内容')
          void refresh()
        }
        setWriteError(adminNotesErrorMessage(reason, fallback))
        return false
      } finally {
        if (isMounted()) setPending(false)
      }
    },
    [commitSnapshot, isMounted, refresh],
  )

  const create = useCallback(
    (input: { title: string; body: string }) =>
      execute(async () => {
        const result = await createAdminNote(input)
        return {
          notes: mergeNote(peekSnapshot(), result.note),
          revision: result.revision,
        }
      }, '发布留言失败，请稍后重试'),
    [execute, peekSnapshot],
  )

  const update = useCallback(
    (id: string, input: { title: string; body: string; version: number }) =>
      execute(async () => {
        const result = await updateAdminNote(id, input)
        return {
          notes: mergeNote(peekSnapshot(), result.note),
          revision: result.revision,
        }
      }, '保存留言失败，请稍后重试'),
    [execute, peekSnapshot],
  )

  const remove = useCallback(
    (id: string, version: number) =>
      execute(async () => {
        const result = await deleteAdminNote(id, version)
        return {
          notes: (peekSnapshot()?.notes ?? []).filter((note) => note.id !== id),
          revision: result.revision,
        }
      }, '删除留言失败，请稍后重试'),
    [execute, peekSnapshot],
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
    remove,
    clearWriteError,
  }
}
