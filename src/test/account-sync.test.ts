import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import {
  isRemoteNewer,
  pendingForRemote,
  shouldSyncNow,
} from '@/store/account/sync'
import { signatureOf } from '@/store/account/signature'
import type { CloudProfile, ProfilePayload } from '@/types'

const payload: ProfilePayload = {
  settings: DEFAULT_SETTINGS,
  sites: SEED_SITES,
  engines: BUILTIN_ENGINES,
  board: emptyBoard(),
}

function profile(updatedAt: number): CloudProfile {
  return {
    meta: {
      slug: 'flyleaf',
      isPublic: true,
      version: 3,
      updatedAt,
    },
    data: payload,
  }
}

describe('账户同步判定', () => {
  it('首次登录与无远端数据分别进入确认分支', () => {
    expect(pendingForRemote(null, null)?.reason).toBe('new-account')
    expect(pendingForRemote(profile(1_000), null)?.reason).toBe('first-login')
  })

  it('远端超出容差才算更新，容差内保持本地', () => {
    const marker = { syncedAt: 1_000, signature: 'local' }

    expect(isRemoteNewer(profile(2_501), marker)).toBe(true)
    expect(pendingForRemote(profile(2_501), marker)?.reason).toBe('remote-newer')
    expect(isRemoteNewer(profile(2_500), marker)).toBe(false)
    expect(pendingForRemote(profile(2_500), marker)).toBeNull()
  })

  it('只有登录、就绪、无待确认、无应用中和签名变化时才自动同步', () => {
    const base = {
      status: 'authed' as const,
      ready: true,
      dataReady: true,
      pending: null,
      applying: false,
      currentSignature: 'next',
      lastSyncedSignature: 'previous',
    }

    expect(shouldSyncNow(base)).toBe(true)
    expect(shouldSyncNow({ ...base, status: 'anon' })).toBe(false)
    expect(shouldSyncNow({ ...base, ready: false })).toBe(false)
    expect(shouldSyncNow({ ...base, dataReady: false })).toBe(false)
    expect(
      shouldSyncNow({
        ...base,
        pending: { reason: 'conflict', remote: profile(1_000) },
      }),
    ).toBe(false)
    expect(shouldSyncNow({ ...base, applying: true })).toBe(false)
    expect(shouldSyncNow({ ...base, lastSyncedSignature: 'next' })).toBe(false)
  })

  it('相同数据生成相同签名，任一数据域变化都会改变签名', () => {
    expect(signatureOf(payload)).toBe(signatureOf({ ...payload, engines: [...BUILTIN_ENGINES] }))
    expect(
      signatureOf({
        ...payload,
        settings: { ...DEFAULT_SETTINGS, search: { ...DEFAULT_SETTINGS.search, engineId: 'bing' } },
      }),
    ).not.toBe(signatureOf(payload))
  })
})
