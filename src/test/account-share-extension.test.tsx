import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const accountState = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}))

vi.mock('@/store/account-store', () => ({
  useAccount: () => accountState.value,
}))

vi.mock('@/lib/platform/runtime', () => ({
  IS_EXTENSION_BUILD: true,
}))

import { AccountShareSection } from '../features/account/AccountShareSection'

beforeEach(() => {
  accountState.value = {
    meta: {
      slug: 'alice',
      isPublic: true,
      version: 3,
      updatedAt: 2,
    },
    saveShare: vi.fn(),
  }
})

afterEach(() => {
  cleanup()
})

describe('浏览器扩展公开主页地址', () => {
  it('使用网站域名而不是 chrome-extension 地址', () => {
    render(<AccountShareSection />)

    expect(screen.getByText('https://nav.diaomao.icu/u/alice')).toBeInTheDocument()
    expect(
      screen
        .getAllByRole('link')
        .some((link) => link.getAttribute('href') === 'https://nav.diaomao.icu/u/alice'),
    ).toBe(true)
  })
})
