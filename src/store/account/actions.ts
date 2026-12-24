import {
  useCallback,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react'
import { toast } from 'sonner'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { seedSitesForLocale } from '@/config/seed-sites'
import {
  getMyProfile,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
  updateAccount,
  updateShare,
} from '@/lib/api/cloud'
import { localizedErrorMessage } from '@/lib/i18n'
import { currentLocale, translateCurrent } from '@/lib/i18n/current'
import type { CloudProfile, CloudUser, ProfileMeta, ProfilePayload } from '@/types'
import { readMarker } from './marker'
import { payloadOf } from './signature'
import { decideSyncAfterFetch, localSyncSignatures } from './reconcile'
import type { AccountStatus, PendingResolution } from './types'

interface AccountActionsOptions {
  pending: PendingResolution | null
  dataReady: boolean
  stateRef: MutableRefObject<ProfilePayload>
  userRef: MutableRefObject<CloudUser | null>
  lastSyncedSignatureRef: MutableRefObject<string>
  setUser: Dispatch<SetStateAction<CloudUser | null>>
  setStatus: Dispatch<SetStateAction<AccountStatus>>
  setAccountOpen: Dispatch<SetStateAction<boolean>>
  setPending: Dispatch<SetStateAction<PendingResolution | null>>
  updateMeta: (next: ProfileMeta | null) => void
  updateReady: (next: boolean) => void
  applySnapshot: (data: ProfilePayload, meta: ProfileMeta | null) => void
  applyRemote: (remote: CloudProfile, notify?: boolean) => void
  performSync: (force?: boolean, pullFirst?: boolean) => Promise<void>
  setSyncState: Dispatch<SetStateAction<'idle' | 'syncing' | 'synced' | 'error'>>
  setSyncError: Dispatch<SetStateAction<string | null>>
}

export function useAccountActions(options: AccountActionsOptions) {
  const {
    pending,
    dataReady,
    stateRef,
    userRef,
    lastSyncedSignatureRef,
    setUser,
    setStatus,
    setAccountOpen,
    setPending,
    updateMeta,
    updateReady,
    applySnapshot,
    applyRemote,
    performSync,
    setSyncState,
    setSyncError,
  } = options

  const ensureDataReady = useCallback(() => {
    if (dataReady) return true
    toast.info(translateCurrent('account.toast.dataLoading'))
    return false
  }, [dataReady])

  const finishAuth = useCallback(
    async (nextUser: CloudUser) => {
      setUser(nextUser)
      userRef.current = nextUser
      setStatus('authed')
      setAccountOpen(false)
      const remoteResponse = await getMyProfile()
      const remote = remoteResponse.profile
      updateMeta(remote?.meta ?? null)
      const marker = readMarker(nextUser.id)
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
    },
    [
      applyRemote,
      lastSyncedSignatureRef,
      performSync,
      setAccountOpen,
      setPending,
      setStatus,
      setUser,
      stateRef,
      updateMeta,
      updateReady,
      userRef,
    ],
  )

  const login = useCallback(
    async (input: { email: string; password: string; turnstileToken?: string }) => {
      if (!ensureDataReady()) return
      const response = await apiLogin(input)
      await finishAuth(response.user)
    },
    [ensureDataReady, finishAuth],
  )

  const register = useCallback(
    async (input: {
      email: string
      password: string
      displayName: string
      turnstileToken?: string
    }) => {
      if (!ensureDataReady()) return
      const response = await apiRegister(input)
      await finishAuth(response.user)
    },
    [ensureDataReady, finishAuth],
  )

  const connectExtension = useCallback(
    async (user: CloudUser) => {
      if (!ensureDataReady()) return
      await finishAuth(user)
    },
    [ensureDataReady, finishAuth],
  )

  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } catch (error) {
      toast.error(
        localizedErrorMessage(
          error,
          translateCurrent('account.toast.logoutFailed'),
        ),
      )
      return
    }
    setUser(null)
    userRef.current = null
    updateMeta(null)
    updateReady(false)
    setPending(null)
    setStatus('anon')
    setSyncState('idle')
    setSyncError(null)
    lastSyncedSignatureRef.current = ''
    toast.success(translateCurrent('account.toast.loggedOut'))
  }, [
    lastSyncedSignatureRef,
    setPending,
    setStatus,
    setSyncError,
    setSyncState,
    setUser,
    updateMeta,
    updateReady,
    userRef,
  ])

  const resolvePending = useCallback(
    async (choice: 'local' | 'cloud') => {
      if (!ensureDataReady()) return
      const resolution = pending
      const currentUser = userRef.current
      if (!resolution || !currentUser) return
      if (choice === 'cloud') {
        if (resolution.remote) {
          applyRemote(resolution.remote)
        } else {
          const defaults = payloadOf(
            DEFAULT_SETTINGS,
            seedSitesForLocale(currentLocale()),
            BUILTIN_ENGINES.map((engine) => ({ ...engine })),
          )
          applySnapshot(defaults, null)
        }
        setPending(null)
        updateReady(true)
        if (!resolution.remote) {
          window.setTimeout(() => {
            void performSync(true)
          }, 80)
        }
        return
      }

      setPending(null)
      updateReady(true)
      await performSync(true)
    },
    [
      applySnapshot,
      applyRemote,
      ensureDataReady,
      pending,
      performSync,
      setPending,
      updateReady,
      userRef,
    ],
  )

  const saveShare = useCallback(
    async (input: { isPublic: boolean; slug: string }) => {
      const response = await updateShare(input)
      if (response.profile) {
        updateMeta(response.profile)
        toast.success(
          translateCurrent(
            response.profile.isPublic
              ? 'account.toast.shareEnabled'
              : 'account.toast.shareDisabled',
          ),
        )
      }
      return response.profile
    },
    [updateMeta],
  )

  const saveAccount = useCallback(
    async (input: {
      displayName?: string
      currentPassword?: string
      newPassword?: string
    }) => {
      const response = await updateAccount(input)
      setUser(response.user)
      userRef.current = response.user
      toast.success(translateCurrent('account.toast.accountUpdated'))
    },
    [setUser, userRef],
  )

  const syncNow = useCallback(async () => {
    if (!ensureDataReady()) return
    await performSync(true, true)
  }, [ensureDataReady, performSync])

  return {
    login,
    register,
    connectExtension,
    logout,
    resolvePending,
    saveShare,
    saveAccount,
    syncNow,
  }
}
