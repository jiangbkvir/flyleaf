import { render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import type { Settings } from '@/types'

const state = vi.hoisted(() => ({
  settings: null as Settings | null,
  accountId: 'alice',
}))
const resolveFaviconBlob = vi.hoisted(() => vi.fn())

vi.mock('@/store/app-store', () => ({
  useApp: () => ({ settings: state.settings }),
}))
vi.mock('@/store/account-store', () => ({
  useAccount: () => ({ user: { id: state.accountId } }),
}))
vi.mock('@/lib/model/favicon/favicon-media', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/model/favicon/favicon-media')>()
  return { ...original, resolveFaviconBlob }
})

import { useFaviconSync } from '@/app/shell/use-favicon-sync'

function Harness() {
  useFaviconSync()
  return null
}

function settingsWith(mediaId?: string): Settings {
  return {
    ...DEFAULT_SETTINGS,
    appearance: {
      ...DEFAULT_SETTINGS.appearance,
      favicon: mediaId ? { mediaId } : {},
    },
  }
}

function iconLink() {
  return document.querySelector<HTMLLinkElement>('link[rel="icon"]')
}

beforeEach(() => {
  state.settings = settingsWith('icon_1')
  state.accountId = 'alice'
  resolveFaviconBlob.mockReset()
  resolveFaviconBlob.mockResolvedValue(new Blob(['icon'], { type: 'image/png' }))
  document.head.innerHTML = '<link rel="icon" type="image/svg+xml" href="/favicon.svg">'
})

afterEach(() => {
  document.head.innerHTML = ''
})

describe('自定义 favicon 运行时同步', () => {
  it('账户媒体解析完成后替换标签页图标，清除设置后恢复默认', async () => {
    const { rerender } = render(<Harness />)

    await waitFor(() =>
      expect(iconLink()?.getAttribute('href')).toMatch(/^data:image\/png;base64,/),
    )
    expect(resolveFaviconBlob).toHaveBeenCalledWith(
      expect.objectContaining({
        appearance: expect.objectContaining({ favicon: { mediaId: 'icon_1' } }),
      }),
      'alice',
    )

    state.settings = settingsWith()
    rerender(<Harness />)

    expect(iconLink()?.getAttribute('href')).toBe('/favicon.svg')
    expect(iconLink()?.type).toBe('image/svg+xml')
  })

  it('账号切换后重新解析，失败时回退默认图标', async () => {
    state.accountId = 'bob'
    resolveFaviconBlob.mockRejectedValueOnce(new Error('network'))
    const { rerender } = render(<Harness />)

    await waitFor(() => expect(iconLink()?.getAttribute('href')).toBe('/favicon.svg'))
    expect(resolveFaviconBlob).toHaveBeenCalledWith(expect.anything(), 'bob')

    state.accountId = 'alice'
    rerender(<Harness />)

    await waitFor(() =>
      expect(iconLink()?.getAttribute('href')).toMatch(/^data:image\/png;base64,/),
    )
    expect(resolveFaviconBlob).toHaveBeenLastCalledWith(expect.anything(), 'alice')
  })
})
