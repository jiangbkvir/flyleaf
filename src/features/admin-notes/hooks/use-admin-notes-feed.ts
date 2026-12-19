import { useCallback, useEffect, useRef, useState } from 'react'
import { getAdminNotes } from '@/lib/api/admin-notes'
import { useI18n } from '@/lib/i18n'
import {
  getAdminNotesCache,
  setAdminNotesCache,
} from '@/lib/storage/admin-notes-cache'
import type { AdminNotesSnapshot } from '@/types'
import { adminNotesErrorMessage } from '../model/errors'

export type AdminNotesPhase = 'idle' | 'loading' | 'ready' | 'error'

interface UseAdminNotesFeedOptions {
  open: boolean
  accountKey: string
}

export function useAdminNotesFeed({ open, accountKey }: UseAdminNotesFeedOptions) {
  const { t } = useI18n()
  const [snapshot, setSnapshot] = useState<AdminNotesSnapshot | null>(null)
  const [phase, setPhase] = useState<AdminNotesPhase>('idle')
  const [refreshing, setRefreshing] = useState(false)
  const [stale, setStale] = useState(false)
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && !navigator.onLine,
  )
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const snapshotRef = useRef<AdminNotesSnapshot | null>(null)
  const requestRef = useRef(0)
  const commitSequenceRef = useRef(0)
  const mountedRef = useRef(true)

  const commitSnapshot = useCallback(
    (
      next: AdminNotesSnapshot,
      fetchedAt = Date.now(),
      persist = true,
      allowRevisionRollback = false,
    ) => {
      if (!mountedRef.current) return false
      const current = snapshotRef.current
      if (
        !allowRevisionRollback &&
        current &&
        next.revision < current.revision
      ) {
        return false
      }
      commitSequenceRef.current += 1
      snapshotRef.current = next
      setSnapshot(next)
      setLastFetchedAt(fetchedAt)
      if (persist) {
        void setAdminNotesCache(next, fetchedAt, { allowRevisionRollback })
      }
      return true
    },
    [],
  )

  const refresh = useCallback(async () => {
    if (!open) return
    const request = ++requestRef.current
    const commitSequence = commitSequenceRef.current
    setRefreshing(true)
    setError(null)
    try {
      const next = await getAdminNotes()
      if (!mountedRef.current || request !== requestRef.current) return
      if (commitSequenceRef.current === commitSequence) {
        commitSnapshot(next, Date.now(), true, true)
      }
      setStale(false)
      setPhase('ready')
    } catch (reason) {
      if (!mountedRef.current || request !== requestRef.current) return
      setError(
        adminNotesErrorMessage(
          reason,
          t('adminNotes.errors.load'),
          t,
        ),
      )
      setStale(Boolean(snapshotRef.current))
      setPhase(snapshotRef.current ? 'ready' : 'error')
    } finally {
      if (mountedRef.current && request === requestRef.current) setRefreshing(false)
    }
  }, [commitSnapshot, open, t])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!open) {
      requestRef.current += 1
      setRefreshing(false)
      return
    }
    let active = true
    setPhase(snapshotRef.current ? 'ready' : 'loading')
    setError(null)
    void (async () => {
      const cached = await getAdminNotesCache()
      if (!active) return
      if (
        cached &&
        (!snapshotRef.current || cached.revision >= snapshotRef.current.revision)
      ) {
        commitSnapshot(
          { notes: cached.notes, revision: cached.revision },
          cached.fetchedAt,
          false,
        )
        setPhase('ready')
      }
      await refresh()
    })()
    return () => {
      active = false
      requestRef.current += 1
    }
  }, [accountKey, commitSnapshot, open, refresh])

  useEffect(() => {
    const handleOnline = () => {
      setOffline(false)
      if (open) void refresh()
    }
    const handleOffline = () => setOffline(true)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [open, refresh])

  return {
    notes: snapshot?.notes ?? [],
    revision: snapshot?.revision ?? 0,
    phase,
    refreshing,
    stale,
    offline,
    lastFetchedAt,
    error,
    refresh,
    commitSnapshot,
    peekSnapshot: () => snapshotRef.current,
    isMounted: () => mountedRef.current,
  }
}
