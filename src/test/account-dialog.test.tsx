import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const accountState = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}))

vi.mock('@/store/account-store', () => ({
  useAccount: () => accountState.value,
}))

vi.mock('@/lib/api/cloud', () => ({
  getMediaQuota: vi.fn(async () => ({ used: 1024, limit: 2048, items: [] })),
}))

vi.mock('@/lib/platform/runtime', () => ({
  IS_EXTENSION_BUILD: false,
}))

import { AccountDialog } from '../features/account/AccountDialog'

function setAccount(overrides: Record<string, unknown>) {
  accountState.value = {
    status: 'anon',
    user: null,
    meta: null,
    syncState: 'synced',
    syncError: null,
    accountOpen: true,
    setAccountOpen: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    saveShare: vi.fn(),
    saveAccount: vi.fn(),
    syncNow: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

beforeEach(() => {
  setAccount({})
})

describe('AccountDialog 拆分后的界面契约', () => {
  it('未登录时展示登录和注册表单', () => {
    render(<AccountDialog />)

    expect(screen.getByRole('heading', { name: '账户与云端' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '登录' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '注册' })).toBeInTheDocument()
  })

  it('切换到注册后展示昵称与确认密码字段', () => {
    render(<AccountDialog />)

    fireEvent.mouseDown(screen.getByRole('tab', { name: '注册' }))
    fireEvent.click(screen.getByRole('tab', { name: '注册' }))

    expect(screen.getByLabelText('昵称')).toBeInTheDocument()
    expect(screen.getByLabelText('确认密码')).toBeInTheDocument()
  })

  it('已登录时展示分享、同步与账户信息，并保留同步错误', async () => {
    setAccount({
      status: 'authed',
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
      syncState: 'error',
      syncError: '同步服务暂不可用',
    })

    render(<AccountDialog />)

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('同步失败')).toBeInTheDocument()
    expect(screen.getByText('同步服务暂不可用')).toBeInTheDocument()
    expect(screen.getByText('公开主页')).toBeInTheDocument()
    expect(screen.getByText('同步与媒体')).toBeInTheDocument()
    expect(screen.getByText('账户信息')).toBeInTheDocument()
    expect(screen.getByText(`${window.location.origin}/u/alice`)).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('1.0 KB / 2.0 KB')).toBeInTheDocument()
    })
  })
})
