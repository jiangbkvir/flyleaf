import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalizedError } from '@/lib/i18n'

const accountState = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}))

const cloudMocks = vi.hoisted(() => ({
  getMediaQuota: vi.fn(async () => ({ used: 1024, limit: 2048, items: [] })),
}))

const toastMocks = vi.hoisted(() => ({
  error: vi.fn(),
  success: vi.fn(),
}))

vi.mock('@/store/account-store', () => ({
  useAccount: () => accountState.value,
}))
vi.mock('@/lib/api/cloud', () => cloudMocks)
vi.mock('sonner', () => ({ toast: toastMocks }))

import { AccountProfileSection } from '../features/account/AccountProfileSection'
import { AccountShareSection } from '../features/account/AccountShareSection'
import { AccountSignedInPanel } from '../features/account/AccountSignedInPanel'
import { AccountSyncSection } from '../features/account/AccountSyncSection'

function setAccount(overrides: Record<string, unknown> = {}) {
  accountState.value = {
    user: {
      id: 'user-1',
      email: 'alice@example.com',
      displayName: 'Alice',
      createdAt: 1,
      isAdmin: false,
    },
    meta: {
      slug: 'alice',
      isPublic: true,
      version: 3,
      updatedAt: 2,
    },
    syncState: 'synced',
    syncError: null,
    saveShare: vi.fn(),
    saveAccount: vi.fn(),
    syncNow: vi.fn(),
    logout: vi.fn(),
    setAccountOpen: vi.fn(),
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  cloudMocks.getMediaQuota.mockResolvedValue({ used: 1024, limit: 2048, items: [] })
  setAccount()
})

afterEach(() => {
  cleanup()
})

describe('账户分享设置', () => {
  it('公开状态下非法分享地址会拒绝保存并提示', () => {
    render(<AccountShareSection />)

    fireEvent.change(screen.getByLabelText('分享地址'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: '保存分享设置' }))

    expect(accountState.value.saveShare).not.toHaveBeenCalled()
    expect(toastMocks.error).toHaveBeenCalledWith(
      '分享地址需为 3–24 位小写字母、数字或连字符',
    )
  })

  it('合法地址会保存当前公开状态', async () => {
    const saveShare = vi.fn(async () => undefined)
    setAccount({ saveShare })
    render(<AccountShareSection />)

    fireEvent.change(screen.getByLabelText('分享地址'), { target: { value: 'my-page' } })
    fireEvent.click(screen.getByRole('button', { name: '保存分享设置' }))

    await waitFor(() => {
      expect(saveShare).toHaveBeenCalledWith({ isPublic: true, slug: 'my-page' })
    })
  })

  it('关闭公开主页后不展示可复制链接', () => {
    setAccount({
      meta: {
        slug: 'alice',
        isPublic: false,
        version: 3,
        updatedAt: 2,
      },
    })
    render(<AccountShareSection />)

    expect(screen.queryByRole('button', { name: '复制分享链接' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '打开公开主页' })).not.toBeInTheDocument()
  })

  it('点击复制会写入公开地址并提示', async () => {
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    render(<AccountShareSection />)

    fireEvent.click(screen.getByRole('button', { name: '复制分享链接' }))

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/u/alice`)
    expect(toastMocks.success).toHaveBeenCalledWith('分享链接已复制')
  })

  it('保存失败时展示组件层错误提示', async () => {
    setAccount({
      saveShare: vi.fn(async () => {
        throw new LocalizedError('云端拒绝')
      }),
    })
    render(<AccountShareSection />)

    fireEvent.click(screen.getByRole('button', { name: '保存分享设置' }))

    await waitFor(() => {
      expect(toastMocks.error).toHaveBeenCalledWith('云端拒绝')
    })
  })

  it('分享保存遇到未知异常时使用本地兜底文案', async () => {
    setAccount({
      saveShare: vi.fn(async () => {
        throw new Error('upstream rejected')
      }),
    })
    render(<AccountShareSection />)

    fireEvent.click(screen.getByRole('button', { name: '保存分享设置' }))

    await waitFor(() => {
      expect(toastMocks.error).toHaveBeenCalledWith('保存失败')
    })
  })
})

describe('账户同步与资料设置', () => {
  it('媒体空间读取成功后点击立即同步调用 syncNow', async () => {
    const syncNow = vi.fn(async () => undefined)
    setAccount({ syncNow })
    render(<AccountSyncSection />)

    await waitFor(() => {
      expect(screen.getByText('1.0 KB / 2.0 KB')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: '立即同步' }))

    expect(syncNow).toHaveBeenCalledOnce()
  })

  it('空白密码字段保存时转换为 undefined', async () => {
    const saveAccount = vi.fn(async () => undefined)
    setAccount({ saveAccount })
    render(<AccountProfileSection />)

    fireEvent.change(screen.getByLabelText('昵称'), { target: { value: 'Alice 2' } })
    fireEvent.click(screen.getByRole('button', { name: '保存账户信息' }))

    await waitFor(() => {
      expect(saveAccount).toHaveBeenCalledWith({
        displayName: 'Alice 2',
        currentPassword: undefined,
        newPassword: undefined,
      })
    })
  })

  it('账户保存失败时提示错误并保留表单', async () => {
    const saveAccount = vi.fn(async () => {
      throw new LocalizedError('账户服务不可用')
    })
    setAccount({ saveAccount })
    render(<AccountProfileSection />)

    fireEvent.change(screen.getByLabelText('昵称'), { target: { value: 'Alice 2' } })
    fireEvent.click(screen.getByRole('button', { name: '保存账户信息' }))

    await waitFor(() => {
      expect(toastMocks.error).toHaveBeenCalledWith('账户服务不可用')
    })
    expect(screen.getByLabelText('昵称')).toHaveValue('Alice 2')
  })

  it('账户保存遇到未知异常时使用本地兜底文案', async () => {
    const saveAccount = vi.fn(async () => {
      throw new Error('account service unavailable')
    })
    setAccount({ saveAccount })
    render(<AccountProfileSection />)

    fireEvent.click(screen.getByRole('button', { name: '保存账户信息' }))

    await waitFor(() => {
      expect(toastMocks.error).toHaveBeenCalledWith('保存失败')
    })
  })
})

describe('已登录面板', () => {
  it('退出登录先关闭账户弹窗再调用 logout', () => {
    const logout = vi.fn(async () => undefined)
    const setAccountOpen = vi.fn()
    setAccount({ logout, setAccountOpen })
    render(<AccountSignedInPanel />)

    fireEvent.click(screen.getByRole('button', { name: '退出登录' }))

    expect(setAccountOpen).toHaveBeenCalledWith(false)
    expect(logout).toHaveBeenCalledOnce()
  })
})
