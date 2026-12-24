import { Suspense } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CloudProfile, ProfilePayload } from '@/types'

const accountState = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}))

vi.mock('@/store/account-store', () => ({
  useAccount: () => accountState.value,
}))

import { PendingDialog } from '@/features/account'

const remote: CloudProfile = {
  meta: { slug: 'alice', isPublic: true, version: 5, updatedAt: 5_000 },
  data: {} as ProfilePayload,
}

function setAccount(overrides: Record<string, unknown> = {}) {
  accountState.value = {
    pending: { reason: 'conflict', remote },
    resolvePending: vi.fn(async () => undefined),
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  setAccount()
})

afterEach(() => {
  cleanup()
})

describe('PendingDialog 真冲突确认', () => {
  function renderDialog() {
    return render(
      <Suspense fallback={null}>
        <PendingDialog />
      </Suspense>,
    )
  }

  it('展示真冲突文案与云端版本信息', async () => {
    renderDialog()

    expect(await screen.findByText('检测到同步冲突')).toBeInTheDocument()
    expect(
      screen.getByText(
        '本机有尚未同步的修改，云端也已被其他设备更新。请选择要保留的版本，再继续自动同步。',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/v5/)).toBeInTheDocument()
  })

  it('选择载入云端时调用云端分支', async () => {
    const resolvePending = vi.fn(async () => undefined)
    setAccount({ resolvePending })
    renderDialog()

    fireEvent.click(await screen.findByRole('button', { name: /载入云端主页/ }))

    await waitFor(() => {
      expect(resolvePending).toHaveBeenCalledWith('cloud')
    })
  })

  it('选择使用本机数据时调用覆盖云端分支', async () => {
    const resolvePending = vi.fn(async () => undefined)
    setAccount({ resolvePending })
    renderDialog()

    fireEvent.click(await screen.findByRole('button', { name: /使用本机数据/ }))

    await waitFor(() => {
      expect(resolvePending).toHaveBeenCalledWith('local')
    })
  })
})
