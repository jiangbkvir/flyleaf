import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { BUILTIN_ENGINES } from '@/config/search-engines'
import { SEED_SITES } from '@/config/seed-sites'
import { LocalizedError } from '@/lib/i18n'
import { emptyBoard } from '@/lib/model/board/board'
import { useAccountActions } from '@/store/account/actions'
import { writeMarker } from '@/store/account/marker'
import { localSyncSignatures } from '@/store/account/reconcile'
import type { AccountStatus, PendingResolution } from '@/store/account/types'
import type { CloudProfile, CloudUser, ProfileMeta, ProfilePayload } from '@/types'

const cloudMocks = vi.hoisted(() => ({
  getMyProfile: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
  updateAccount: vi.fn(),
  updateShare: vi.fn(),
}))

const toastMocks = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
  success: vi.fn(),
}))

vi.mock('@/lib/api/cloud', () => cloudMocks)
vi.mock('sonner', () => ({ toast: toastMocks }))

const user: CloudUser = {
  id: 'user-1',
  email: 'alice@example.com',
  displayName: 'Alice',
  createdAt: 10,
  isAdmin: false,
}

const nextUser: CloudUser = {
  ...user,
  displayName: 'Alice 2',
}

const payload: ProfilePayload = {
  settings: DEFAULT_SETTINGS,
  sites: SEED_SITES,
  engines: BUILTIN_ENGINES,
  board: emptyBoard(),
}

const meta: ProfileMeta = {
  slug: 'alice',
  isPublic: true,
  version: 4,
  updatedAt: 2_000,
}

function remoteProfile(updatedAt: number, data: ProfilePayload = payload): CloudProfile {
  return {
    meta: { ...meta, updatedAt },
    data,
  }
}

type ActionOptions = Parameters<typeof useAccountActions>[0]

function setup(
  pending: PendingResolution | null = null,
  currentUser: CloudUser | null = user,
  lastSignature = '',
  dataReady = true,
  localData: ProfilePayload = payload,
) {
  const stateRef: MutableRefObject<ProfilePayload> = { current: localData }
  const userRef: MutableRefObject<CloudUser | null> = { current: currentUser }
  const lastSyncedSignatureRef: MutableRefObject<string> = { current: lastSignature }
  const setters = {
    setUser: vi.fn<Dispatch<SetStateAction<CloudUser | null>>>(),
    setStatus: vi.fn<Dispatch<SetStateAction<AccountStatus>>>(),
    setAccountOpen: vi.fn<Dispatch<SetStateAction<boolean>>>(),
    setPending: vi.fn<Dispatch<SetStateAction<PendingResolution | null>>>(),
    setSyncState: vi.fn<Dispatch<SetStateAction<'idle' | 'syncing' | 'synced' | 'error'>>>(),
    setSyncError: vi.fn<Dispatch<SetStateAction<string | null>>>(),
  }
  const updateMeta = vi.fn<(next: ProfileMeta | null) => void>()
  const updateReady = vi.fn<(next: boolean) => void>()
  const applySnapshot = vi.fn<(data: ProfilePayload, nextMeta: ProfileMeta | null) => void>()
  const applyRemote = vi.fn<(remote: CloudProfile) => void>()
  const performSync = vi.fn<(force?: boolean, pullFirst?: boolean) => Promise<void>>(
    async () => undefined,
  )

  const options: ActionOptions = {
    pending,
    dataReady,
    stateRef,
    userRef,
    lastSyncedSignatureRef,
    ...setters,
    updateMeta,
    updateReady,
    applySnapshot,
    applyRemote,
    performSync,
  }
  const hook = renderHook(() => useAccountActions(options))
  return {
    ...hook,
    stateRef,
    userRef,
    lastSyncedSignatureRef,
    setters,
    updateMeta,
    updateReady,
    applySnapshot,
    applyRemote,
    performSync,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
  cloudMocks.getMyProfile.mockResolvedValue({ profile: null })
  cloudMocks.login.mockResolvedValue({ user, profile: null })
  cloudMocks.logout.mockResolvedValue({ ok: true })
  cloudMocks.register.mockResolvedValue({ user, profile: null })
  cloudMocks.updateAccount.mockResolvedValue({ user: nextUser })
  cloudMocks.updateShare.mockResolvedValue({ profile: meta })
})

describe('useAccountActions 身份与会话', () => {
  it('本地数据未水合时拦截登录和注册', async () => {
    const { result } = setup(null, null, '', false)

    await act(async () => {
      await result.current.login({
        email: user.email,
        password: 'secret-123',
      })
      await result.current.register({
        email: user.email,
        password: 'secret-123',
        displayName: user.displayName,
      })
    })

    expect(cloudMocks.login).not.toHaveBeenCalled()
    expect(cloudMocks.register).not.toHaveBeenCalled()
    expect(toastMocks.info).toHaveBeenCalledWith('本地数据正在加载，请稍候')
  })

  it('登录成功后写入用户、状态并关闭账户弹窗', async () => {
    const { result, setters, updateMeta, updateReady } = setup()
    const input = { email: user.email, password: 'secret-123' }

    await act(async () => {
      await result.current.login(input)
    })

    expect(cloudMocks.login).toHaveBeenCalledWith(input)
    expect(setters.setUser).toHaveBeenCalledWith(user)
    expect(setters.setStatus).toHaveBeenCalledWith('authed')
    expect(setters.setAccountOpen).toHaveBeenCalledWith(false)
    expect(updateMeta).toHaveBeenCalledWith(null)
    expect(setters.setPending).toHaveBeenCalledWith({
      reason: 'new-account',
      remote: null,
    })
    expect(updateReady).not.toHaveBeenCalled()
  })

  it('注册成功同样走首次登录流程并传递注册资料', async () => {
    const { result, setters } = setup()
    const input = {
      email: user.email,
      password: 'secret-123',
      displayName: 'Alice',
      turnstileToken: 'turnstile-token',
    }

    await act(async () => {
      await result.current.register(input)
    })

    expect(cloudMocks.register).toHaveBeenCalledWith(input)
    expect(setters.setUser).toHaveBeenCalledWith(user)
    expect(setters.setStatus).toHaveBeenCalledWith('authed')
    expect(setters.setPending).toHaveBeenCalledWith({
      reason: 'new-account',
      remote: null,
    })
  })

  it('远端没有新数据时使用已有 marker 完成就绪', async () => {
    writeMarker(user.id, { syncedAt: 1_000, signature: 'marker-signature' })
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remoteProfile(1_000) })
    const { result, setters, updateMeta, updateReady, lastSyncedSignatureRef } = setup()

    await act(async () => {
      await result.current.login({ email: user.email, password: 'secret-123' })
    })

    expect(updateMeta).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'alice', version: 4 }),
    )
    expect(setters.setPending).not.toHaveBeenCalled()
    expect(updateReady).toHaveBeenCalledWith(true)
    expect(lastSyncedSignatureRef.current).toBe('marker-signature')
  })

  it('本机无改动且云端更新时自动载入云端，不弹确认框', async () => {
    writeMarker(user.id, {
      syncedAt: 1_000,
      signature: localSyncSignatures(payload).raw,
    })
    const remote = remoteProfile(3_000)
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remote })
    const { result, setters, applyRemote, updateReady } = setup()

    await act(async () => {
      await result.current.login({ email: user.email, password: 'secret-123' })
    })

    expect(applyRemote).toHaveBeenCalledWith(remote, true)
    expect(setters.setPending).not.toHaveBeenCalled()
    expect(updateReady).toHaveBeenCalledWith(true)
  })

  it('本机有未同步改动且云端也更新时进入冲突确认', async () => {
    writeMarker(user.id, { syncedAt: 1_000, signature: 'old-signature' })
    const remote = remoteProfile(3_000, { ...payload, engines: [] })
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remote })
    const { result, setters, updateReady } = setup()

    await act(async () => {
      await result.current.login({ email: user.email, password: 'secret-123' })
    })

    expect(setters.setPending).toHaveBeenCalledWith({
      reason: 'conflict',
      remote,
    })
    expect(updateReady).not.toHaveBeenCalled()
  })

  it('本机与云端内容一致时直接采用云端版本，不弹确认框', async () => {
    writeMarker(user.id, { syncedAt: 1_000, signature: 'old-signature' })
    const remote = remoteProfile(3_000)
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remote })
    const { result, setters, applyRemote } = setup()

    await act(async () => {
      await result.current.login({ email: user.email, password: 'secret-123' })
    })

    expect(applyRemote).toHaveBeenCalledWith(remote, true)
    expect(setters.setPending).not.toHaveBeenCalled()
  })

  it('首次登录发现云端数据时仍保留合并选择', async () => {
    const remote = remoteProfile(3_000)
    cloudMocks.getMyProfile.mockResolvedValue({ profile: remote })
    const { result, setters, applyRemote } = setup()

    await act(async () => {
      await result.current.login({ email: user.email, password: 'secret-123' })
    })

    expect(applyRemote).not.toHaveBeenCalled()
    expect(setters.setPending).toHaveBeenCalledWith({
      reason: 'first-login',
      remote,
    })
  })

  it('扩展连接复用认证完成逻辑', async () => {
    cloudMocks.getMyProfile.mockResolvedValue({ profile: null })
    const { result, setters } = setup()

    await act(async () => {
      await result.current.connectExtension(user)
    })

    expect(cloudMocks.getMyProfile).toHaveBeenCalledOnce()
    expect(setters.setUser).toHaveBeenCalledWith(user)
    expect(setters.setStatus).toHaveBeenCalledWith('authed')
  })

  it('退出失败时保留当前会话并提示错误', async () => {
    cloudMocks.logout.mockRejectedValue(new LocalizedError('网络不可用'))
    const { result, setters, updateMeta, updateReady, userRef } = setup()

    await act(async () => {
      await result.current.logout()
    })

    expect(toastMocks.error).toHaveBeenCalledWith('网络不可用')
    expect(setters.setUser).not.toHaveBeenCalled()
    expect(setters.setStatus).not.toHaveBeenCalled()
    expect(setters.setPending).not.toHaveBeenCalled()
    expect(updateMeta).not.toHaveBeenCalled()
    expect(updateReady).not.toHaveBeenCalled()
    expect(userRef.current).toBe(user)
  })

  it('退出失败遇到未知异常时使用本地兜底文案', async () => {
    cloudMocks.logout.mockRejectedValue(new Error('upstream network failure'))
    const { result, setters, updateMeta, updateReady, userRef } = setup()

    await act(async () => {
      await result.current.logout()
    })

    expect(toastMocks.error).toHaveBeenCalledWith('退出登录失败，请重试')
    expect(setters.setUser).not.toHaveBeenCalled()
    expect(setters.setStatus).not.toHaveBeenCalled()
    expect(updateMeta).not.toHaveBeenCalled()
    expect(updateReady).not.toHaveBeenCalled()
    expect(userRef.current).toBe(user)
  })

  it('退出成功时清空用户、同步状态和 marker 引用', async () => {
    const { result, setters, userRef, lastSyncedSignatureRef, updateMeta, updateReady } =
      setup(null, user, 'synced-signature')

    await act(async () => {
      await result.current.logout()
    })

    expect(setters.setUser).toHaveBeenCalledWith(null)
    expect(setters.setStatus).toHaveBeenCalledWith('anon')
    expect(setters.setPending).toHaveBeenCalledWith(null)
    expect(setters.setSyncState).toHaveBeenCalledWith('idle')
    expect(setters.setSyncError).toHaveBeenCalledWith(null)
    expect(updateMeta).toHaveBeenCalledWith(null)
    expect(updateReady).toHaveBeenCalledWith(false)
    expect(userRef.current).toBeNull()
    expect(lastSyncedSignatureRef.current).toBe('')
    expect(toastMocks.success).toHaveBeenCalledWith('已退出登录')
  })
})

describe('useAccountActions 待确认选择', () => {
  it('本地数据未水合时拦截冲突选择与立即同步', async () => {
    const remote = remoteProfile(3_000)
    const { result, setters, applyRemote, performSync } = setup(
      { reason: 'conflict', remote },
      user,
      '',
      false,
    )

    await act(async () => {
      await result.current.resolvePending('cloud')
      await result.current.syncNow()
    })

    expect(applyRemote).not.toHaveBeenCalled()
    expect(setters.setPending).not.toHaveBeenCalled()
    expect(performSync).not.toHaveBeenCalled()
    expect(toastMocks.info).toHaveBeenCalledTimes(2)
  })

  it('选择云端且有远端资料时直接应用远端', async () => {
    const remote = remoteProfile(3_000)
    const { result, setters, applyRemote, applySnapshot, performSync, updateReady } = setup(
      { reason: 'conflict', remote },
    )

    await act(async () => {
      await result.current.resolvePending('cloud')
    })

    expect(applyRemote).toHaveBeenCalledWith(remote)
    expect(applySnapshot).not.toHaveBeenCalled()
    expect(setters.setPending).toHaveBeenCalledWith(null)
    expect(updateReady).toHaveBeenCalledWith(true)
    expect(performSync).not.toHaveBeenCalled()
  })

  it('选择云端但远端为空时应用默认资料并延迟强制同步', async () => {
    vi.useFakeTimers()
    const { result, setters, applySnapshot, performSync, updateReady } = setup({
      reason: 'new-account',
      remote: null,
    })

    await act(async () => {
      await result.current.resolvePending('cloud')
    })
    expect(applySnapshot).toHaveBeenCalledWith(
      expect.objectContaining({
        settings: DEFAULT_SETTINGS,
        sites: SEED_SITES,
        engines: expect.any(Array),
        board: expect.any(Object),
      }),
      null,
    )
    expect(setters.setPending).toHaveBeenCalledWith(null)
    expect(updateReady).toHaveBeenCalledWith(true)

    await act(async () => {
      vi.advanceTimersByTime(80)
      await Promise.resolve()
    })
    expect(performSync).toHaveBeenCalledWith(true)
    vi.useRealTimers()
  })

  it('选择本地时清空待确认并立即强制同步', async () => {
    const { result, setters, performSync, updateReady } = setup({
      reason: 'first-login',
      remote: remoteProfile(3_000),
    })

    await act(async () => {
      await result.current.resolvePending('local')
    })

    expect(setters.setPending).toHaveBeenCalledWith(null)
    expect(updateReady).toHaveBeenCalledWith(true)
    expect(performSync).toHaveBeenCalledWith(true)
  })

  it('没有待确认或没有用户时不执行选择动作', async () => {
    const { result, setters, performSync } = setup(null, null)

    await act(async () => {
      await result.current.resolvePending('cloud')
      await result.current.resolvePending('local')
    })

    expect(setters.setPending).not.toHaveBeenCalled()
    expect(performSync).not.toHaveBeenCalled()
  })
})

describe('useAccountActions 资料操作', () => {
  it('保存分享设置后更新 meta 并提示成功', async () => {
    const { result, updateMeta } = setup()

    const resultMeta = await result.current.saveShare({ isPublic: true, slug: 'alice' })

    expect(cloudMocks.updateShare).toHaveBeenCalledWith({ isPublic: true, slug: 'alice' })
    expect(updateMeta).toHaveBeenCalledWith(meta)
    expect(resultMeta).toBe(meta)
    expect(toastMocks.success).toHaveBeenCalledWith('公开主页已更新')
  })

  it('关闭公开主页使用对应提示，空 profile 不更新 meta', async () => {
    cloudMocks.updateShare.mockResolvedValue({ profile: null })
    const { result, updateMeta } = setup()

    const resultMeta = await result.current.saveShare({ isPublic: false, slug: 'alice' })

    expect(resultMeta).toBeNull()
    expect(updateMeta).not.toHaveBeenCalled()
    expect(toastMocks.success).not.toHaveBeenCalled()

    cloudMocks.updateShare.mockResolvedValue({
      profile: { ...meta, isPublic: false },
    })
    await result.current.saveShare({ isPublic: false, slug: 'alice' })
    expect(toastMocks.success).toHaveBeenCalledWith('公开主页已关闭')
  })

  it('保存账户后同步 user 引用并提示成功', async () => {
    const { result, setters, userRef } = setup()

    await result.current.saveAccount({
      displayName: 'Alice 2',
      currentPassword: 'old-password',
      newPassword: 'new-password',
    })

    expect(cloudMocks.updateAccount).toHaveBeenCalledWith({
      displayName: 'Alice 2',
      currentPassword: 'old-password',
      newPassword: 'new-password',
    })
    expect(setters.setUser).toHaveBeenCalledWith(nextUser)
    expect(userRef.current).toBe(nextUser)
    expect(toastMocks.success).toHaveBeenCalledWith('账户信息已更新')
  })

  it('syncNow 请求先拉取云端再决定上传或载入', async () => {
    const { result, performSync } = setup()

    await result.current.syncNow()

    expect(performSync).toHaveBeenCalledWith(true, true)
  })
})
