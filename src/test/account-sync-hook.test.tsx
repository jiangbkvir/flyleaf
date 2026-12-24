import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { ApiError } from '@/lib/api/cloud'
import { emptyBoard } from '@/lib/model/board/board'
import { writeMarker } from '@/store/account/marker'
import { useAccountSync } from '@/store/account/sync'
import { signatureOf } from '@/store/account/signature'
import type { AccountStatus, PendingResolution } from '@/store/account/types'
import type { CloudProfile, CloudUser, ProfileMeta, ProfilePayload } from '@/types'

const cloudMocks = vi.hoisted(() => ({
  getMyProfile: vi.fn(),
  getSession: vi.fn(),
  putMyProfile: vi.fn(),
  uploadMedia: vi.fn(),
}))

const toastMocks = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
  success: vi.fn(),
}))

vi.mock('@/lib/api/cloud', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api/cloud')>()
  return {
    ...actual,
    getMyProfile: cloudMocks.getMyProfile,
    getSession: cloudMocks.getSession,
    putMyProfile: cloudMocks.putMyProfile,
    uploadMedia: cloudMocks.uploadMedia,
  }
})
vi.mock('sonner', () => ({ toast: toastMocks }))

const user: CloudUser = {
  id: 'user-1',
  email: 'alice@example.com',
  displayName: 'Alice',
  createdAt: 10,
  isAdmin: false,
}

const payload: ProfilePayload = {
  settings: DEFAULT_SETTINGS,
  sites: SEED_SITES,
  engines: BUILTIN_ENGINES,
  board: emptyBoard(),
}

function remoteProfile(
  updatedAt: number,
  version = 5,
  data: ProfilePayload = payload,
): CloudProfile {
  return {
    meta: { slug: 'alice', isPublic: false, version, updatedAt },
    data,
  }
}

function setup(localData: ProfilePayload = payload) {
  const stateRef: MutableRefObject<ProfilePayload> = { current: localData }
  const userRef: MutableRefObject<CloudUser | null> = { current: user }
  const metaRef: MutableRefObject<ProfileMeta | null> = { current: null }
  const readyRef: MutableRefObject<boolean> = { current: true }
  const applyingRef: MutableRefObject<boolean> = { current: false }
  const lastSyncedSignatureRef: MutableRefObject<string> = { current: '' }
  const setStatus = vi.fn<Dispatch<SetStateAction<AccountStatus>>>()
  const setUser = vi.fn<Dispatch<SetStateAction<CloudUser | null>>>()
  const setSyncState = vi.fn<Dispatch<SetStateAction<'idle' | 'syncing' | 'synced' | 'error'>>>()
  const setSyncError = vi.fn<Dispatch<SetStateAction<string | null>>>()
  const setPending = vi.fn<Dispatch<SetStateAction<PendingResolution | null>>>()
  const updateMeta = vi.fn((next: ProfileMeta | null) => {
    metaRef.current = next
  })
  const updateReady = vi.fn((next: boolean) => {
    readyRef.current = next
  })
  const replaceAllData = vi.fn((data: ProfilePayload) => {
    stateRef.current = data
  })

  const hook = renderHook(() =>
    useAccountSync({
      staticMode: false,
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
      status: 'loading',
      ready: false,
      dataReady: true,
      pending: null,
      currentState: stateRef.current,
      updateMeta,
      updateReady,
      replaceAllData,
    }),
  )

  return {
    ...hook,
    stateRef,
    metaRef,
    readyRef,
    applyingRef,
    lastSyncedSignatureRef,
    setPending,
    updateMeta,
    updateReady,
    replaceAllData,
    setSyncState,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
  cloudMocks.getSession.mockResolvedValue({ user: null })
  cloudMocks.getMyProfile.mockResolvedValue({ profile: null })
  cloudMocks.uploadMedia.mockResolvedValue({ ok: true })
})

describe('useAccountSync 云端优先协调', () => {
  it('启动时本机无改动会静默载入更新后的云端并写入新标记', async () => {
    const remote = remoteProfile(5_000, 5, { ...payload, engines: [] })
    writeMarker(user.id, { syncedAt: 1_000, signature: signatureOf(payload) })
    cloudMocks.getSession.mockResolvedValue({ user })
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remote })
    const {
      replaceAllData,
      setPending,
      lastSyncedSignatureRef,
      updateReady,
      applyingRef,
    } = setup()

    await waitFor(() => {
      expect(replaceAllData).toHaveBeenCalledWith(remote.data)
    })

    expect(setPending).not.toHaveBeenCalled()
    expect(updateReady).toHaveBeenCalledWith(true)
    expect(lastSyncedSignatureRef.current).toBe(signatureOf(remote.data))
    expect(applyingRef.current).toBe(true)
    expect(JSON.parse(window.localStorage.getItem(`flyleaf.v1.cloud.${user.id}`) ?? '{}')).toEqual({
      syncedAt: 5_000,
      signature: signatureOf(remote.data),
    })
    expect(toastMocks.info).toHaveBeenCalledWith('已自动载入云端最新版本 v5')
  })

  it('启动时本机与云端分叉会提示冲突且不覆盖本机', async () => {
    const remote = remoteProfile(5_000, 5, { ...payload, engines: [] })
    writeMarker(user.id, { syncedAt: 1_000, signature: 'previous' })
    cloudMocks.getSession.mockResolvedValue({ user })
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remote })
    const { replaceAllData, setPending, lastSyncedSignatureRef } = setup()

    await waitFor(() => {
      expect(setPending).toHaveBeenCalledWith({
        reason: 'conflict',
        remote,
      })
    })

    expect(replaceAllData).not.toHaveBeenCalled()
    expect(lastSyncedSignatureRef.current).toBe('previous')
  })

  it('手动同步先拉取云端，本机干净时直接载入而不上传', async () => {
    const remote = remoteProfile(5_000, 5, { ...payload, engines: [] })
    writeMarker(user.id, { syncedAt: 1_000, signature: signatureOf(payload) })
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remote })
    const { result, replaceAllData, setPending } = setup()

    await act(async () => {
      await result.current.performSync(true, true)
    })

    expect(cloudMocks.getMyProfile).toHaveBeenCalledOnce()
    expect(replaceAllData).toHaveBeenCalledWith(remote.data)
    expect(cloudMocks.putMyProfile).not.toHaveBeenCalled()
    expect(setPending).not.toHaveBeenCalled()
    expect(toastMocks.info).toHaveBeenCalledWith('已自动载入云端最新版本 v5')
  })

  it('手动同步发现本机有改动且云端未变时上传本机', async () => {
    const remote = remoteProfile(1_000, 4)
    const saved = remoteProfile(6_000, 5)
    writeMarker(user.id, { syncedAt: 1_000, signature: 'previous' })
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remote })
    cloudMocks.putMyProfile.mockResolvedValue({ profile: saved.meta })
    const { result, metaRef, lastSyncedSignatureRef, replaceAllData, updateMeta } = setup()

    await act(async () => {
      await result.current.performSync(true, true)
    })

    expect(updateMeta).toHaveBeenCalledWith(remote.meta)
    expect(cloudMocks.putMyProfile).toHaveBeenCalledWith(payload, 4)
    expect(replaceAllData).not.toHaveBeenCalled()
    expect(metaRef.current).toEqual(saved.meta)
    expect(lastSyncedSignatureRef.current).toBe(signatureOf(payload))
  })

  it('同步进行中再次请求先拉取时会排队并保留先拉取标记', async () => {
    let resolveFetch: ((value: { profile: CloudProfile | null }) => void) | undefined
    const pendingFetch = new Promise<{ profile: CloudProfile | null }>((resolve) => {
      resolveFetch = resolve
    })
    cloudMocks.getMyProfile
      .mockReturnValueOnce(pendingFetch)
      .mockResolvedValueOnce({ profile: null })
    const { result } = setup()

    let firstRun: Promise<void> = Promise.resolve()
    await act(async () => {
      firstRun = result.current.performSync(true, true)
    })
    expect(cloudMocks.getMyProfile).toHaveBeenCalledTimes(1)

    await act(async () => {
      await result.current.performSync(true, true)
    })
    expect(cloudMocks.getMyProfile).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveFetch?.({ profile: null })
      await firstRun
    })

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100))
    })

    expect(cloudMocks.getMyProfile).toHaveBeenCalledTimes(2)
    expect(cloudMocks.putMyProfile).not.toHaveBeenCalled()
  })

  it('上传遇到冲突且云端内容一致时自动采用云端版本', async () => {
    const conflict = remoteProfile(6_000, 5)
    writeMarker(user.id, { syncedAt: 1_000, signature: 'previous' })
    cloudMocks.putMyProfile.mockRejectedValue(
      new ApiError(409, '云端数据已被其他设备更新', 'version_conflict', {
        profile: conflict,
      }),
    )
    const { result, replaceAllData, setPending, updateReady, lastSyncedSignatureRef } = setup()

    await act(async () => {
      await result.current.performSync(true)
    })

    expect(cloudMocks.putMyProfile).toHaveBeenCalledOnce()
    expect(replaceAllData).toHaveBeenCalledWith(conflict.data)
    expect(setPending).not.toHaveBeenCalled()
    expect(updateReady).not.toHaveBeenCalledWith(false)
    expect(lastSyncedSignatureRef.current).toBe(signatureOf(conflict.data))
    expect(toastMocks.info).toHaveBeenCalledWith('已自动载入云端最新版本 v5')
  })

  it('上传遇到冲突且内容不同才进入冲突确认', async () => {
    const conflict = remoteProfile(6_000, 5, { ...payload, engines: [] })
    writeMarker(user.id, { syncedAt: 1_000, signature: 'previous' })
    cloudMocks.putMyProfile.mockRejectedValue(
      new ApiError(409, '云端数据已被其他设备更新', 'version_conflict', {
        profile: conflict,
      }),
    )
    const { result, replaceAllData, setPending, updateReady } = setup()

    await act(async () => {
      await result.current.performSync(true)
    })

    expect(replaceAllData).not.toHaveBeenCalled()
    expect(updateReady).toHaveBeenCalledWith(false)
    expect(setPending).toHaveBeenCalledWith({
      reason: 'conflict',
      remote: conflict,
    })
  })
})
