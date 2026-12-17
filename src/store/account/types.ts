import { createContext } from 'react'
import type { CloudProfile, CloudUser, ProfileMeta } from '@/types'

export type AccountStatus = 'loading' | 'anon' | 'authed'
export type SyncState = 'idle' | 'syncing' | 'synced' | 'error'
export type PendingReason = 'new-account' | 'first-login' | 'remote-newer' | 'conflict'

export interface PendingResolution {
  reason: PendingReason
  remote: CloudProfile | null
}

export interface AccountContextValue {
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
  connectExtension: (user: CloudUser) => Promise<void>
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

export const AccountContext = createContext<AccountContextValue | null>(null)
