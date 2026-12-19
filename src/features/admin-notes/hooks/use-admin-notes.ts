import { useAdminNotesFeed } from './use-admin-notes-feed'
import { useAdminNotesMutations } from './use-admin-notes-mutations'

interface UseAdminNotesOptions {
  open: boolean
  accountKey: string
  isAdmin: boolean
}

export function useAdminNotes({ open, accountKey, isAdmin }: UseAdminNotesOptions) {
  const feed = useAdminNotesFeed({ open, accountKey })
  const mutations = useAdminNotesMutations({
    accountKey,
    refresh: feed.refresh,
    commitSnapshot: feed.commitSnapshot,
    peekSnapshot: feed.peekSnapshot,
    isMounted: feed.isMounted,
  })

  return {
    notes: feed.notes,
    revision: feed.revision,
    canManage: isAdmin && !mutations.permissionLost,
    phase: feed.phase,
    refreshing: feed.refreshing,
    stale: feed.stale,
    offline: feed.offline,
    lastFetchedAt: feed.lastFetchedAt,
    error: feed.error,
    writeError: mutations.writeError,
    conflict: mutations.conflict,
    pending: mutations.pending,
    refresh: feed.refresh,
    create: mutations.create,
    update: mutations.update,
    move: mutations.move,
    remove: mutations.remove,
    clearWriteError: mutations.clearWriteError,
  }
}
