import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { STATIC_MODE } from '@/lib/platform/runtime'
import { clearLegacyCloudMediaCache } from '@/lib/storage/media-store'
import { useApp } from '@/store/app-store'
import type { ProfilePayload } from '@/types'
import { useAccountActions } from './actions'
import { useAccountMediaCacheLifecycle } from './media-cache-lifecycle'
import { useAccountSession } from './session'
import { useAccountSync } from './sync'
import { AccountContext, type PendingResolution, type SyncState } from './types'

export function AccountProvider({ children }: { children: ReactNode }) {
  const { settings, sites, engines, board, tools, dataReady, replaceAllData } = useApp()
  const session = useAccountSession(STATIC_MODE)
  useAccountMediaCacheLifecycle(session.user?.id)
  const [syncState, setSyncState] = useState<SyncState>('idle')
  const [syncError, setSyncError] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingResolution | null>(null)
  const [accountOpen, setAccountOpen] = useState(false)

  const stateRef = useRef<ProfilePayload>({ settings, sites, engines, board, tools })
  stateRef.current = { settings, sites, engines, board, tools }
  const currentState = useMemo(
    () => ({ settings, sites, engines, board, tools }),
    [settings, sites, engines, board, tools],
  )

  useEffect(() => {
    void clearLegacyCloudMediaCache()
  }, [])

  const { performSync, applyRemote, applySnapshot } = useAccountSync({
    staticMode: STATIC_MODE,
    stateRef,
    userRef: session.userRef,
    metaRef: session.metaRef,
    readyRef: session.readyRef,
    applyingRef: session.applyingRef,
    lastSyncedSignatureRef: session.lastSyncedSignatureRef,
    setStatus: session.setStatus,
    setUser: session.setUser,
    setSyncState,
    setSyncError,
    setPending,
    status: session.status,
    ready: session.ready,
    dataReady,
    pending,
    currentState,
    updateMeta: session.updateMeta,
    updateReady: session.updateReady,
    replaceAllData,
  })

  const actions = useAccountActions({
    pending,
    stateRef,
    userRef: session.userRef,
    lastSyncedSignatureRef: session.lastSyncedSignatureRef,
    setUser: session.setUser,
    setStatus: session.setStatus,
    setAccountOpen,
    setPending,
    updateMeta: session.updateMeta,
    updateReady: session.updateReady,
    applySnapshot,
    applyRemote,
    performSync,
    setSyncState,
    setSyncError,
    dataReady,
  })

  const value = useMemo(
    () => ({
      status: session.status,
      user: session.user,
      meta: session.meta,
      syncState,
      syncError,
      pending,
      accountOpen,
      setAccountOpen,
      ...actions,
    }),
    [
      session.status,
      session.user,
      session.meta,
      syncState,
      syncError,
      pending,
      accountOpen,
      actions,
    ],
  )

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
}

export function useAccount() {
  const context = useContext(AccountContext)
  if (!context) throw new Error('useAccount must be used within AccountProvider')
  return context
}
