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
  ApiError,
  getMyProfile,
  getSession,
  putMyProfile,
  uploadMedia,
} from '@/lib/api/cloud'
import { getMedia } from '@/lib/storage/media-store'
import { customMediaIds, stripTransientUrls } from '@/lib/model/share/share'
import type { CloudProfile, CloudUser, ProfileMeta, ProfilePayload } from '@/types'
import { conflictProfileFromError } from './conflict'
import { readMarker, writeMarker, type Marker } from './marker'
import { signatureOf } from './signature'
import type { AccountStatus, PendingResolution, SyncState } from './types'

const REMOTE_NEWER_TOLERANCE_MS = 1500

export function isRemoteNewer(
  remote: CloudProfile | null,
  marker: Marker,
): boolean {
  return Boolean(remote && remote.meta.updatedAt > marker.syncedAt + REMOTE_NEWER_TOLERANCE_MS)
}

export function pendingForRemote(
  remote: CloudProfile | null,
  marker: Marker | null,
): PendingResolution | null {
  if (!marker) {
    return {
      reason: remote ? 'first-login' : 'new-account',
      remote,
    }
  }
  if (isRemoteNewer(remote, marker)) {
    return { reason: 'remote-newer', remote }
  }
  return null
}

export function shouldSyncNow({
  status,
  ready,
  pending,
  applying,
  currentSignature,
  lastSyncedSignature,
}: {
  status: AccountStatus
  ready: boolean
  pending: PendingResolution | null
  applying: boolean
  currentSignature: string
  lastSyncedSignature: string
}) {
  return (
    status === 'authed' &&
    ready &&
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
    pending,
    currentState,
    updateMeta,
    updateReady,
    replaceAllData,
  } = options

  const syncingRef = useRef(false)
  const queuedRef = useRef(false)
  const errorNotifiedRef = useRef(false)

  const performSync = useCallback(async (force = false) => {
    if (staticMode) return
    const currentUser = userRef.current
    if (!currentUser) return
    if (!readyRef.current && !force) return
    if (syncingRef.current) {
      queuedRef.current = true
      return
    }
    syncingRef.current = true
    setSyncState('syncing')
    const snapshot = stateRef.current
    const signature = signatureOf(snapshot)
    try {
      for (const mediaId of customMediaIds(snapshot.settings)) {
        const record = await getMedia(mediaId)
        if (record) {
          await uploadMedia(mediaId, record.blob, record.name)
        }
      }
      const clean = stripTransientUrls(snapshot)
      const response = await putMyProfile(clean, metaRef.current?.version ?? 0)
      if (response.profile) {
        updateMeta(response.profile)
        writeMarker(currentUser.id, {
          syncedAt: response.profile.updatedAt,
          signature,
        })
      }
      lastSyncedSignatureRef.current = signature
      setSyncState('synced')
      setSyncError(null)
      errorNotifiedRef.current = false
    } catch (error) {
      const conflict = conflictProfileFromError(error)
      if (conflict) {
        updateMeta(conflict.meta)
        updateReady(false)
        setSyncState('idle')
        setPending({ reason: 'conflict', remote: conflict })
        return
      }
      setSyncState('error')
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : '同步失败'
      setSyncError(message)
      if (!errorNotifiedRef.current) {
        toast.error(`云端同步失败：${message}`)
        errorNotifiedRef.current = true
      }
    } finally {
      syncingRef.current = false
      if (queuedRef.current) {
        queuedRef.current = false
        window.setTimeout(() => {
          void performSync()
        }, 60)
      }
    }
  }, [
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
  ])

  const applyRemote = useCallback(
    (remote: CloudProfile) => {
      applyingRef.current = true
      lastSyncedSignatureRef.current = signatureOf(remote.data)
      replaceAllData(remote.data)
      updateMeta(remote.meta)
      if (userRef.current) {
        writeMarker(userRef.current.id, {
          syncedAt: remote.meta.updatedAt,
          signature: signatureOf(remote.data),
        })
      }
      window.setTimeout(() => {
        applyingRef.current = false
      }, 1400)
    },
    [applyingRef, lastSyncedSignatureRef, replaceAllData, updateMeta, userRef],
  )

  useEffect(() => {
    if (staticMode) {
      setStatus('anon')
      return
    }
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
        const pending = pendingForRemote(remote, marker)
        if (pending) {
          if (marker) lastSyncedSignatureRef.current = marker.signature
          if (pending.reason === 'remote-newer') updateReady(false)
          setPending(pending)
          return
        }
        lastSyncedSignatureRef.current = marker?.signature ?? ''
        updateReady(true)
        if (!remote) {
          window.setTimeout(() => {
            void performSync(true)
          }, 80)
        }
      } catch {
        if (!cancelled) {
          setStatus('anon')
          setSyncError('无法连接云端服务')
        }
      }
    }
    void bootstrap()
    return () => {
      cancelled = true
    }
  }, [
    lastSyncedSignatureRef,
    performSync,
    setPending,
    setStatus,
    setSyncError,
    setUser,
    staticMode,
    updateMeta,
    updateReady,
    userRef,
  ])

  useEffect(() => {
    const currentSignature = signatureOf(currentState)
    if (
      !shouldSyncNow({
        status,
        ready,
        pending,
        applying: applyingRef.current,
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
    status,
    ready,
    pending,
    applyingRef,
    lastSyncedSignatureRef,
    performSync,
  ])

  return { performSync, applyRemote }
}
