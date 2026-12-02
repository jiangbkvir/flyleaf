import { useCallback, useEffect, useRef, useState } from 'react'
import type { CloudUser, ProfileMeta } from '@/types'
import type { AccountStatus } from './types'

export function useAccountSession(staticMode: boolean) {
  const [status, setStatus] = useState<AccountStatus>(staticMode ? 'anon' : 'loading')
  const [user, setUser] = useState<CloudUser | null>(null)
  const [meta, setMeta] = useState<ProfileMeta | null>(null)
  const [ready, setReady] = useState(false)
  const userRef = useRef<CloudUser | null>(null)
  const metaRef = useRef<ProfileMeta | null>(null)
  const readyRef = useRef(false)
  const applyingRef = useRef(false)
  const lastSyncedSignatureRef = useRef('')

  const updateMeta = useCallback((next: ProfileMeta | null) => {
    metaRef.current = next
    setMeta(next)
  }, [])

  const updateReady = useCallback((next: boolean) => {
    readyRef.current = next
    setReady(next)
  }, [])

  useEffect(() => {
    userRef.current = user
  }, [user])

  return {
    status,
    setStatus,
    user,
    setUser,
    meta,
    ready,
    userRef,
    metaRef,
    readyRef,
    applyingRef,
    lastSyncedSignatureRef,
    updateMeta,
    updateReady,
  }
}
