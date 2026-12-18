import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BackgroundLayer } from '@/features/wallpaper'
import { AppProvider } from '@/store/app-store'

function mockMatchMedia() {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    })),
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('BackgroundLayer', () => {
  it('在没有 AccountProvider 时仍能渲染', () => {
    mockMatchMedia()

    render(
      <AppProvider persist={false}>
        <BackgroundLayer />
      </AppProvider>,
    )

    expect(screen.getByTestId('background-layer')).toBeInTheDocument()
  })
})
