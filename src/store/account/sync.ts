import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react'
import { toast } from 'sonner'
import {
  getMyProfile,
  getSession,
  putMyProfile,
  uploadMedia,
} from '@/lib/api/cloud'
import { getMedia } from '@/lib/storage/media-store'
import { faviconStorageName } from '@/lib/model/favicon/favicon-media'
import { LocalizedError, localizedErrorMessage } from '@/lib/i18n'
import { translateCurrent } from '@/lib/i18n/current'
import { customMediaIds, stripTransientUrls } from '@/lib/model/share/share'
import type { CloudProfile, CloudUser, ProfileMeta, ProfilePayload } from '@/types'
import { conflictProfileFromError } from './conflict'
import { readMarker, writeMarker } from './marker'
import {
  decideSyncAfterFetch,
  decideVersionConflict,
  localSyncSignatures,
} from './reconcile'
import { signatureOf } from './signature'
import { useSyncQuietWindow } from './quiet-window'
import type { AccountStatus, PendingResolution, SyncState } from './types'

export function shouldSyncNow({
  status,
  ready,
  dataReady,
  pending,
  applying,
  currentSignature,
  lastSyncedSignature,
}: {
  status: AccountStatus
  ready: boolean
  dataReady: boolean
  pending: PendingResolution | null
  applying: boolean
  currentSignature: string
  lastSyncedSignature: string
}) {
  return (
    status === 'authed' &&
    ready &&
    dataReady &&
    !pending &&
    !applying &&
    currentSignature !== lastSyncedSignature
  )
}

interface AccountSyncOptions {
  staticMode: boolean
  stateRef: MutableRefObject<ProfilePayload>
  userRef: MutableRefObject<CloudUser | null>
  metaRef: MutableRefObject<ProfileMeta | null>
  readyRef: MutableRefObject<boolean>
  applyingRef: MutableRefObject<boolean>
  lastSyncedSignatureRef: MutableRefObject<string>
  setStatus: Dispatch<SetStateAction<AccountStatus>>
  setUser: Dispatch<SetStateAction<CloudUser | null>>
  setSyncState: Dispatch<SetStateAction<SyncState>>
  setSyncError: Dispatch<SetStateAction<string | null>>
  setPending: Dispatch<SetStateAction<PendingResolution | null>>
  status: AccountStatus
  ready: boolean
  dataReady: boolean
  pending: PendingResolution | null
  currentState: ProfilePayload
  updateMeta: (next: ProfileMeta | null) => void
  updateReady: (next: boolean) => void
  replaceAllData: (data: ProfilePayload) => void
}

export function useAccountSync(options: AccountSyncOptions) {
  const {
    staticMode,
    stateRef,
    userRef,
    metaRef,
    readyRef,
    applyingRef,
    lastSyncedSignatureRef,
    setStatus,
    setUser,
    setSyncState,
    setSyncError,
    setPending,
    status,
    ready,
    dataReady,
    pending,
    currentState,
    updateMeta,
    updateReady,
    replaceAllData,
  } = options

  const syncingRef = useRef(false)
  const queuedRef = useRef<{ force: boolean; pullFirst: boolean } | null>(null)
  const quietScheduledRef = useRef(false)
  const quietPullFirstRef = useRef(false)
  const errorNotifiedRef = useRef(false)
  const applyRevisionRef = useRef(0)
  const dataReadyRef = useRef(dataReady)
  dataReadyRef.current = dataReady
  const {
    begin: beginQuietWindow,
    settledRevision,
    waitForSettled,
  } = useSyncQuietWindow(applyingRef)

  const applySnapshot = useCallback(
    (data: ProfilePayload, meta: ProfileMeta | null) => {
      applyRevisionRef.current += 1
      beginQuietWindow()
      lastSyncedSignatureRef.current = signatureOf(data)
      replaceAllData(data)
      updateMeta(meta)
      if (userRef.current && meta) {
        writeMarker(userRef.current.id, {
          syncedAt: meta.updatedAt,
          signature: signatureOf(data),
        })
      }
    },
    [beginQuietWindow, lastSyncedSignatureRef, replaceAllData, updateMeta, userRef],
  )

  const applyRemote = useCallback((remote: CloudProfile, notify = false) => {
    applySnapshot(remote.data, remote.meta)
    if (notify) {
      toast.info(
        translateCurrent('account.toast.cloudAutoLoaded', {
          version: remote.meta.version,
        }),
      )
    }
  }, [applySnapshot])

  const performSync = useCallback(async (force = false, pullFirst = false) => {
    if (staticMode) return
    if (!dataReadyRef.current) return
    const currentUser = userRef.current
    if (!currentUser) return
    if (!readyRef.current && !force) return
    if (syncingRef.current) {
      queuedRef.current = {
        force: force || Boolean(queuedRef.current?.force),
        pullFirst: pullFirst || Boolean(queuedRef.current?.pullFirst),
      }
      return
    }
    if (applyingRef.current) {
      if (!force) return
      if (quietScheduledRef.current) {
        quietPullFirstRef.current = quietPullFirstRef.current || pullFirst
        return
      }
      quietScheduledRef.current = true
      quietPullFirstRef.current = pullFirst
      void waitForSettled().then(() => {
        const nextPullFirst = quietPullFirstRef.current
        quietPullFirstRef.current = false
        quietScheduledRef.current = false
        void performSync(true, nextPullFirst)
      })
      return
    }
    if (
      !force &&
      signatureOf(stateRef.current) === lastSyncedSignatureRef.current
    ) {
      return
    }
    syncingRef.current = true
    setSyncState('syncing')
    const applyRevision = applyRevisionRef.current
    try {
      if (pullFirst) {
        const latest = await getMyProfile()
        if (userRef.current?.id !== currentUser.id || applyRevisionRef.current !== applyRevision) return
        const remote = latest.profile
        const marker = readMarker(currentUser.id)
        const plan = decideSyncAfterFetch(
          remote,
          marker,
          localSyncSignatures(stateRef.current),
        )
        if (plan.kind === 'prompt') {
          if (plan.remote) updateMeta(plan.remote.meta)
          updateReady(false)
          setSyncState('idle')
          setPending({ reason: plan.reason, remote: plan.remote })
          return
        }
        if (plan.kind === 'apply-remote') {
          applyRemote(plan.remote, true)
          setSyncState('synced')
          setSyncError(null)
          errorNotifiedRef.current = false
          return
        }
        if (plan.kind === 'none') {
          if (remote) updateMeta(remote.meta)
          setSyncState('synced')
          setSyncError(null)
          errorNotifiedRef.current = false
          return
        }
        if (plan.kind === 'push') {
          updateMeta(remote?.meta ?? null)
        }
      }
      const snapshot = stateRef.current
      const signature = signatureOf(snapshot)
      for (const mediaId of customMediaIds(snapshot.settings)) {
        const record = await getMedia(mediaId)
        if (record) {
          const name = mediaId === snapshot.settings.appearance.favicon?.mediaId
            ? faviconStorageName(mediaId, record.type)
            : record.name
          await uploadMedia(mediaId, record.blob, name)
        }
      }
      const clean = stripTransientUrls(snapshot)
      const response = await putMyProfile(clean, metaRef.current?.version ?? 0)
      if (userRef.current?.id !== currentUser.id || applyRevisionRef.current !== applyRevision) return
      if (!response.profile) {
        throw new LocalizedError(
          translateCurrent('account.toast.syncConfirmMissing'),
        )
      }
      updateMeta(response.profile)
      writeMarker(currentUser.id, {
        syncedAt: response.profile.updatedAt,
        signature,
      })
      lastSyncedSignatureRef.current = signature
      setSyncState('synced')
      setSyncError(null)
      errorNotifiedRef.current = false
    } catch (error) {
      if (userRef.current?.id !== currentUser.id || applyRevisionRef.current !== applyRevision) return
      const conflict = conflictProfileFromError(error)
      if (conflict) {
        const decision = decideVersionConflict(
          conflict,
          localSyncSignatures(stateRef.current),
          lastSyncedSignatureRef.current,
        )
        if (decision.kind === 'apply-remote') {
          applyRemote(decision.remote, true)
          setSyncState('synced')
          setSyncError(null)
          errorNotifiedRef.current = false
          return
        }
        updateMeta(conflict.meta)
        updateReady(false)
        setSyncState('idle')
        setPending({ reason: 'conflict', remote: conflict })
        return
      }
      setSyncState('error')
      const message = localizedErrorMessage(
        error,
        translateCurrent('account.toast.syncFailed'),
      )
      setSyncError(message)
      if (!errorNotifiedRef.current) {
        toast.error(
          translateCurrent('account.toast.syncFailedWithMessage', { message }),
        )
        errorNotifiedRef.current = true
      }
    } finally {
      syncingRef.current = false
      if (queuedRef.current) {
        const queued = queuedRef.current
        queuedRef.current = null
        window.setTimeout(() => {
          void performSync(queued.force, queued.pullFirst)
        }, 60)
      }
    }
  }, [
    applyRemote,
    applyingRef,
    lastSyncedSignatureRef,
    metaRef,
    readyRef,
    setPending,
    setSyncError,
    setSyncState,
    stateRef,
    staticMode,
    updateMeta,
    updateReady,
    userRef,
    waitForSettled,
  ])

  useEffect(() => {
    if (staticMode) {
      setStatus('anon')
      return
    }
    if (!dataReady) return
    let cancelled = false
    async function bootstrap() {
      try {
        const session = await getSession()
        if (cancelled) return
        if (!session.user) {
          setStatus('anon')
          return
        }
        setUser(session.user)
        userRef.current = session.user
        setStatus('authed')
        const remoteResponse = await getMyProfile().catch(() => ({ profile: null }))
        if (cancelled) return
        const remote = remoteResponse.profile
        updateMeta(remote?.meta ?? null)
        const marker = readMarker(session.user.id)
        const plan = decideSyncAfterFetch(
          remote,
          marker,
          localSyncSignatures(stateRef.current),
        )
        if (marker) lastSyncedSignatureRef.current = marker.signature
        if (plan.kind === 'prompt') {
          setPending({ reason: plan.reason, remote: plan.remote })
          return
        }
        if (plan.kind === 'apply-remote') {
          applyRemote(plan.remote, true)
          updateReady(true)
          return
        }
        updateReady(true)
        if (!remote) {
          window.setTimeout(() => {
            void performSync(true)
          }, 80)
        }
      } catch {
        if (!cancelled) {
          setStatus('anon')
          setSyncError(translateCurrent('account.toast.cloudUnreachable'))
        }
      }
    }
    void bootstrap()
    return () => {
      cancelled = true
    }
  }, [
    applyRemote,
    lastSyncedSignatureRef,
    performSync,
    setPending,
    setStatus,
    setSyncError,
    setUser,
    stateRef,
    staticMode,
    dataReady,
    updateMeta,
    updateReady,
    userRef,
  ])

  useEffect(() => {
    if (
      staticMode ||
      status !== 'authed' ||
      !ready ||
      !dataReady ||
      pending ||
      applyingRef.current
    ) {
      return
    }
    const currentSignature = signatureOf(currentState)
    if (
      !shouldSyncNow({
        status,
        ready,
        dataReady,
        pending,
        applying: false,
        currentSignature,
        lastSyncedSignature: lastSyncedSignatureRef.current,
      })
    ) {
      return
    }
    const timer = window.setTimeout(() => {
      if (!applyingRef.current) void performSync()
    }, 900)
    return () => window.clearTimeout(timer)
  }, [
    currentState,
    dataReady,
    status,
    ready,
    pending,
    staticMode,
    applyingRef,
    lastSyncedSignatureRef,
    performSync,
    settledRevision,
  ])

  return { performSync, applyRemote, applySnapshot }
}
