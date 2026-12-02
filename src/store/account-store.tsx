import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import { emptyBoard } from '@/lib/board'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { getMedia } from '@/lib/media-store'
import { STATIC_MODE } from '@/lib/runtime'
import {
  ApiError,
  getMyProfile,
  getSession,
  login as apiLogin,
  logout as apiLogout,
  putMyProfile,
  register as apiRegister,
  updateAccount,
  updateShare,
  uploadMedia,
} from '@/lib/cloud'
import { customMediaIds, stripTransientUrls } from '@/lib/share'
import { useApp } from '@/store/app-store'
import type {
  CloudProfile,
  CloudUser,
  ProfileMeta,
  ProfilePayload,
  ToolsData,
} from '@/types'

export type AccountStatus = 'loading' | 'anon' | 'authed'
export type SyncState = 'idle' | 'syncing' | 'synced' | 'error'
export type PendingReason = 'new-account' | 'first-login' | 'remote-newer' | 'conflict'

export interface PendingResolution {
  reason: PendingReason
  remote: CloudProfile | null
}

interface Marker {
  syncedAt: number
  signature: string
}

interface AccountContextValue {
  status: AccountStatus
  user: CloudUser | null
  meta: ProfileMeta | null
  syncState: SyncState
  syncError: string | null
  pending: PendingResolution | null
  accountOpen: boolean
  setAccountOpen: (open: boolean) => void
  login: (input: { email: string; password: string; turnstileToken?: string }) => Promise<void>
  register: (input: {
    email: string
    password: string
    displayName: string
    turnstileToken?: string
  }) => Promise<void>
  logout: () => Promise<void>
  resolvePending: (choice: 'local' | 'cloud') => Promise<void>
  saveShare: (input: { isPublic: boolean; slug: string }) => Promise<ProfileMeta | null>
  saveAccount: (input: {
    displayName?: string
    currentPassword?: string
    newPassword?: string
  }) => Promise<void>
  syncNow: () => Promise<void>
}

const AccountContext = createContext<AccountContextValue | null>(null)

function markerKey(userId: string) {
  return `flyleaf.v1.cloud.${userId}`
}

function readMarker(userId: string): Marker | null {
  try {
    const raw = window.localStorage.getItem(markerKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Marker>
    if (typeof parsed.syncedAt !== 'number' || typeof parsed.signature !== 'string') {
      return null
    }
    return { syncedAt: parsed.syncedAt, signature: parsed.signature }
  } catch {
    return null
  }
}

function writeMarker(userId: string, marker: Marker) {
  try {
    window.localStorage.setItem(markerKey(userId), JSON.stringify(marker))
  } catch {
    // localStorage may be unavailable in private mode.
  }
}

function signatureOf(data: ProfilePayload) {
  return JSON.stringify({
    settings: data.settings,
    sites: data.sites,
    engines: data.engines,
    board: data.board,
    tools: data.tools,
  })
}

function payloadOf(
  settings: ProfilePayload['settings'],
  sites: ProfilePayload['sites'],
  engines: ProfilePayload['engines'],
  board: ProfilePayload['board'] = emptyBoard(),
  tools?: ToolsData,
): ProfilePayload {
  return { settings, sites, engines, board, tools }
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const { settings, sites, engines, board, tools, replaceAllData } = useApp()
  const [status, setStatus] = useState<AccountStatus>(STATIC_MODE ? 'anon' : 'loading')
  const [user, setUser] = useState<CloudUser | null>(null)
  const [meta, setMeta] = useState<ProfileMeta | null>(null)
  const [syncState, setSyncState] = useState<SyncState>('idle')
  const [syncError, setSyncError] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingResolution | null>(null)
  const [accountOpen, setAccountOpen] = useState(false)
  const [ready, setReady] = useState(false)

  const stateRef = useRef({ settings, sites, engines, board, tools })
  stateRef.current = { settings, sites, engines, board, tools }
  const userRef = useRef<CloudUser | null>(null)
  const metaRef = useRef<ProfileMeta | null>(null)
  const readyRef = useRef(false)
  const syncingRef = useRef(false)
  const queuedRef = useRef(false)
  const applyingRef = useRef(false)
  const lastSyncedSignatureRef = useRef('')
  const errorNotifiedRef = useRef(false)

  const updateMeta = useCallback((next: ProfileMeta | null) => {
    metaRef.current = next
    setMeta(next)
  }, [])

  const updateReady = useCallback((next: boolean) => {
    readyRef.current = next
    setReady(next)
  }, [])

  const performSync = useCallback(async (force = false) => {
    if (STATIC_MODE) return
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
      if (error instanceof ApiError && error.status === 409) {
        const conflict = (error.payload as {
          profile?: { meta?: ProfileMeta; data?: ProfilePayload }
        } | null)?.profile
        if (conflict?.meta && conflict.data) {
          updateMeta(conflict.meta)
          updateReady(false)
          setSyncState('idle')
          setPending({
            reason: 'conflict',
            remote: { meta: conflict.meta, data: conflict.data },
          })
          return
        }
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
  }, [updateMeta, updateReady])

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
    [replaceAllData, updateMeta],
  )

  useEffect(() => {
    if (STATIC_MODE) {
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
        if (!marker) {
          setPending({
            reason: remote ? 'first-login' : 'new-account',
            remote,
          })
          return
        }
        lastSyncedSignatureRef.current = marker.signature
        if (remote && remote.meta.updatedAt > marker.syncedAt + 1500) {
          updateReady(false)
          setPending({ reason: 'remote-newer', remote })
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
          setSyncError('无法连接云端服务')
        }
      }
    }
    void bootstrap()
    return () => {
      cancelled = true
    }
  }, [performSync, updateMeta, updateReady])

  useEffect(() => {
    if (status !== 'authed' || !ready || pending) return
    const signature = signatureOf({ settings, sites, engines, board, tools })
    if (signature === lastSyncedSignatureRef.current) return
    if (applyingRef.current) return
    const timer = window.setTimeout(() => {
      if (!applyingRef.current) void performSync()
    }, 900)
    return () => window.clearTimeout(timer)
  }, [settings, sites, engines, board, tools, status, ready, pending, performSync])

  useEffect(() => {
    userRef.current = user
  }, [user])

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
      if (!marker) {
        setPending({
          reason: remote ? 'first-login' : 'new-account',
          remote,
        })
        return
      }
      lastSyncedSignatureRef.current = marker.signature
      if (remote && remote.meta.updatedAt > marker.syncedAt + 1500) {
        setPending({ reason: 'remote-newer', remote })
        return
      }
      updateReady(true)
    },
    [updateMeta, updateReady],
  )

  const login = useCallback(
    async (input: { email: string; password: string; turnstileToken?: string }) => {
      const response = await apiLogin(input)
      await finishAuth(response.user)
    },
    [finishAuth],
  )

  const register = useCallback(
    async (input: {
      email: string
      password: string
      displayName: string
      turnstileToken?: string
    }) => {
      const response = await apiRegister(input)
      await finishAuth(response.user)
    },
    [finishAuth],
  )

  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } catch {
      // Clear the local session view even if the network is unavailable.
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
    toast.success('已退出登录')
  }, [updateMeta, updateReady])

  const resolvePending = useCallback(
    async (choice: 'local' | 'cloud') => {
      const resolution = pending
      const currentUser = userRef.current
      if (!resolution || !currentUser) return
      if (choice === 'cloud') {
        if (resolution.remote) {
          applyRemote(resolution.remote)
        } else {
          const defaults = payloadOf(
            DEFAULT_SETTINGS,
            SEED_SITES,
            BUILTIN_ENGINES.map((engine) => ({ ...engine })),
          )
          applyingRef.current = true
          lastSyncedSignatureRef.current = signatureOf(defaults)
          replaceAllData(defaults)
          updateMeta(null)
          window.setTimeout(() => {
            applyingRef.current = false
          }, 1400)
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
    [applyRemote, pending, performSync, replaceAllData, updateMeta, updateReady],
  )

  const saveShare = useCallback(
    async (input: { isPublic: boolean; slug: string }) => {
      const response = await updateShare(input)
      if (response.profile) {
        updateMeta(response.profile)
        toast.success(
          response.profile.isPublic ? '公开主页已更新' : '公开主页已关闭',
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
      toast.success('账户信息已更新')
    },
    [],
  )

  const syncNow = useCallback(async () => {
    await performSync(true)
  }, [performSync])

  const value = useMemo<AccountContextValue>(
    () => ({
      status,
      user,
      meta,
      syncState,
      syncError,
      pending,
      accountOpen,
      setAccountOpen,
      login,
      register,
      logout,
      resolvePending,
      saveShare,
      saveAccount,
      syncNow,
    }),
    [
      status,
      user,
      meta,
      syncState,
      syncError,
      pending,
      accountOpen,
      login,
      register,
      logout,
      resolvePending,
      saveShare,
      saveAccount,
      syncNow,
    ],
  )

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
}

export function useAccount() {
  const context = useContext(AccountContext)
  if (!context) throw new Error('useAccount must be used within AccountProvider')
  return context
}
