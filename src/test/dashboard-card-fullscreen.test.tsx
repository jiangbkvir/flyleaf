import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDashboardCardFullscreen } from '@/widgets/frame/use-dashboard-card-fullscreen'

const root = document.documentElement
let fullscreenElement: Element | null = null
let requestFullscreen: ReturnType<typeof vi.fn>
let exitFullscreen: ReturnType<typeof vi.fn>

beforeEach(() => {
  fullscreenElement = null
  requestFullscreen = vi.fn(async () => undefined)
  exitFullscreen = vi.fn(async () => {
    fullscreenElement = null
  })
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => fullscreenElement,
  })
  Object.defineProperty(root, 'requestFullscreen', {
    configurable: true,
    value: requestFullscreen,
  })
  Object.defineProperty(document, 'exitFullscreen', {
    configurable: true,
    value: exitFullscreen,
  })
})

afterEach(() => {
  cleanup()
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    value: undefined,
  })
  delete (root as Partial<HTMLElement>).requestFullscreen
  delete (document as Partial<Document>).exitFullscreen
})

describe('仪表盘卡片全屏', () => {
  it('沉浸式进入全屏时关闭行内设置并请求原生全屏', async () => {
    const onEnter = vi.fn()
    const { result } = renderHook(() =>
      useDashboardCardFullscreen({ immersive: true, onEnter }),
    )

    await act(async () => {
      result.current.enterFullscreen()
      await Promise.resolve()
    })

    expect(onEnter).toHaveBeenCalledOnce()
    expect(result.current.fullscreen).toBe(true)
    expect(requestFullscreen).toHaveBeenCalledWith({ navigationUI: 'hide' })
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('普通卡片全屏不请求原生全屏', async () => {
    const { result } = renderHook(() =>
      useDashboardCardFullscreen({ immersive: false }),
    )

    await act(async () => {
      result.current.enterFullscreen()
      await Promise.resolve()
    })

    expect(result.current.fullscreen).toBe(true)
    expect(requestFullscreen).not.toHaveBeenCalled()
  })

  it('按 Escape 关闭并恢复页面滚动', async () => {
    const { result } = renderHook(() =>
      useDashboardCardFullscreen({ immersive: false }),
    )

    act(() => result.current.enterFullscreen())
    expect(document.body.style.overflow).toBe('hidden')

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })

    expect(result.current.fullscreen).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('浏览器退出原生全屏时同步关闭页面内全屏', async () => {
    const { result } = renderHook(() =>
      useDashboardCardFullscreen({ immersive: true }),
    )

    await act(async () => {
      result.current.enterFullscreen()
      await Promise.resolve()
    })
    expect(result.current.fullscreen).toBe(true)

    act(() => {
      fullscreenElement = null
      document.dispatchEvent(new Event('fullscreenchange'))
    })

    expect(result.current.fullscreen).toBe(false)
  })

  it('点击遮罩关闭时只退出页面内全屏，不主动退出他人原生全屏', async () => {
    fullscreenElement = root
    const { result } = renderHook(() =>
      useDashboardCardFullscreen({ immersive: false }),
    )

    act(() => result.current.enterFullscreen())
    act(() => result.current.leaveFullscreen())

    expect(result.current.fullscreen).toBe(false)
    expect(exitFullscreen).not.toHaveBeenCalled()
  })
})
