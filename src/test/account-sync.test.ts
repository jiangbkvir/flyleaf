import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { emptyBoard } from '@/lib/model/board/board'
import {
  decideSyncAfterFetch,
  decideVersionConflict,
  isRemoteNewer,
  localSyncSignatures,
} from '@/store/account/reconcile'
import { shouldSyncNow } from '@/store/account/sync'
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
    const local = localSyncSignatures(payload)
    expect(decideSyncAfterFetch(null, null, local)).toEqual({
      kind: 'prompt',
      reason: 'new-account',
      remote: null,
    })
    expect(decideSyncAfterFetch(profile(1_000), null, local)).toEqual({
      kind: 'prompt',
      reason: 'first-login',
      remote: profile(1_000),
    })
  })

  it('本机无改动且远端超出容差时自动载入云端，容差内不处理', () => {
    const local = localSyncSignatures(payload)
    const marker = { syncedAt: 1_000, signature: local.raw }

    expect(isRemoteNewer(profile(2_501), marker)).toBe(true)
    expect(decideSyncAfterFetch(profile(2_501), marker, local)).toEqual({
      kind: 'apply-remote',
      remote: profile(2_501),
    })
    expect(isRemoteNewer(profile(2_500), marker)).toBe(false)
    expect(decideSyncAfterFetch(profile(2_500), marker, local)).toEqual({
      kind: 'none',
    })
  })

  it('本机有改动且远端未变时上传本机', () => {
    const local = localSyncSignatures(payload)
    const marker = { syncedAt: 1_000, signature: 'previous' }

    expect(decideSyncAfterFetch(profile(1_100), marker, local)).toEqual({
      kind: 'push',
    })
    expect(decideSyncAfterFetch(profile(2_000), marker, local)).toEqual({
      kind: 'push',
    })
  })

  it('本机与云端都改动时进入冲突确认', () => {
    const local = localSyncSignatures(payload)
    const marker = { syncedAt: 1_000, signature: 'previous' }
    const remote = {
      meta: { ...profile(3_000).meta },
      data: { ...payload, engines: [] },
    }

    expect(decideSyncAfterFetch(remote, marker, local)).toEqual({
      kind: 'prompt',
      reason: 'conflict',
      remote,
    })
  })

  it('本机有改动但内容与云端一致时直接采用云端版本', () => {
    const local = localSyncSignatures(payload)
    const marker = { syncedAt: 1_000, signature: 'previous' }
    expect(decideSyncAfterFetch(profile(3_000), marker, local)).toEqual({
      kind: 'apply-remote',
      remote: profile(3_000),
    })
  })

  it('有同步标记但云端资料缺失时上传本机重建', () => {
    const local = localSyncSignatures(payload)
    const marker = { syncedAt: 1_000, signature: local.raw }
    expect(decideSyncAfterFetch(null, marker, local)).toEqual({ kind: 'push' })
  })

  it('上传遇到版本冲突时仅真正分叉才提示', () => {
    const local = localSyncSignatures(payload)
    const remote = profile(3_000)

    expect(decideVersionConflict(remote, local, local.raw)).toEqual({
      kind: 'apply-remote',
      remote,
    })
    expect(decideVersionConflict(remote, local, 'previous')).toEqual({
      kind: 'apply-remote',
      remote,
    })

    const diverged = {
      meta: { ...remote.meta },
      data: { ...payload, engines: [] },
    }
    expect(decideVersionConflict(diverged, local, 'previous')).toEqual({
      kind: 'prompt',
      reason: 'conflict',
      remote: diverged,
    })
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
